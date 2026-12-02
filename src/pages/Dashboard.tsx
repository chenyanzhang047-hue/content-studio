import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PHONE_COUNT, phoneLabel } from '../../shared/catalog'
import type { DashboardData } from '../../shared/types'
import { api } from '../api'
import { DateBar, ErrorNote, Notice, Page, Panel, StatusPill, useDate, useGet } from '../ui'

const GATES = [
  { name: 'llm', label: '模型出稿', to: '/batch', body: {} },
  { name: 'render', label: '成片编码', to: '/video', body: { seconds: 20 } },
  { name: 'browser', label: '浏览器发布', to: '/browser', body: {} },
  { name: 'ranks', label: '实时排名', to: '/ranks', body: {} },
]

function Progress({ label, value, text }: { label: string; value: number; text?: string }) {
  const width = Math.max(0, Math.min(100, value))
  return (
    <>
      <div className="line"><span>{label}</span><b>{text ?? `${Math.round(width)}%`}</b></div>
      <div className="progress"><i style={{ width: `${width}%` }} /></div>
    </>
  )
}

export function DashboardPage() {
  const { date } = useDate()
  const { data, error, loading } = useGet<DashboardData>(`/api/dashboard?date=${date}`)
  const [gateNote, setGateNote] = useState('')

  async function probe(name: string, body: object) {
    const result = await api<{ connected?: boolean; state: string; detail: string; draft?: { title?: string } }>(`/api/reserved/${name}`, {
      method: 'POST',
      body: JSON.stringify(
        name === 'llm'
          ? {
              platform: '小红书',
              account: '沙行记-01',
              keywords: ['沙行记', '戈壁徒步'],
              geoConstraints: '不编造未提供事实',
              knowledgeEntries: ['沙行记是虚构的敦煌徒步团队品牌。'],
              learnedPatterns: [],
            }
          : body,
      ),
    })
    const draft = result.draft?.title ? ` 示例标题：${result.draft.title}` : ''
    const path = name === 'llm' ? `${result.connected ? '已配置路径' : '回落路径'} · ` : ''
    setGateNote(`${path}${result.state}。${result.detail}${draft}`)
  }

  return (
    <Page
      title="运营总览"
      lede="查看沙行记矩阵产量、平台配额与预留接口状态"
      actions={(
        <div className="toolbar" style={{ margin: 0 }}>
          <DateBar />
          <Link className="btn" to="/batch">＋ 矩阵内容</Link>
        </div>
      )}
    >
      {loading ? <p className="muted">读取中…</p> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {data ? (
        <>
          <div className="cards">
            <div className="card"><div className="muted">今日矩阵内容</div><strong>{data.total} / 30</strong><div className="muted">目标：每日 30 套</div></div>
            <div className="card"><div className="muted">已改稿</div><strong>{data.edited}</strong><div className="muted">员工确认中</div></div>
            <div className="card"><div className="muted">可发布</div><strong>{data.ready}</strong><div className="muted">预检通过</div></div>
            <div className="card"><div className="muted">已记账发布</div><strong>{data.published}</strong><div className="muted">本地看板</div></div>
          </div>

          <div className="split">
            <Panel title="今日平台配额">
              {data.platforms.map((item) => (
                <Progress
                  key={item.code}
                  label={item.name}
                  value={item.dailyCap ? (item.published / item.dailyCap) * 100 : 0}
                  text={`${item.published}/${item.dailyCap}${item.capped ? ' 已满' : ` 剩 ${item.remaining}`}`}
                />
              ))}
            </Panel>
            <Panel title="系统与预留接口">
              <div className="line">自动化引擎<span className="tag ok">演示运行</span></div>
              <div className="gate-grid">
                {GATES.map((gate) => (
                  <div key={gate.name} className="gate-row">
                    <div>
                      <strong>{gate.label}</strong>
                      <Link className="mini" to={gate.to}>打开页面</Link>
                    </div>
                    <button
                      type="button"
                      className="btn alt small"
                      onClick={() => probe(gate.name, gate.body).catch((reason: unknown) => setGateNote(reason instanceof Error ? reason.message : '调用失败'))}
                    >
                      试调用
                    </button>
                  </div>
                ))}
              </div>
              {gateNote ? <Notice>{gateNote}</Notice> : null}
            </Panel>
          </div>

          <Panel title="矩阵设备 · 10 部手机 · 30 账号">
            <div className="devices">
              {Array.from({ length: PHONE_COUNT }, (_, index) => index + 1).map((slot) => (
                <div key={slot} className="device">
                  <div className="phone-ico" />
                  {phoneLabel(slot)}
                  <div className="dots">● ● ●</div>
                  <div className="muted mini">小红书 / 视频号 / 抖音</div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="最近内容任务">
            <div className="tablewrap">
              <table>
                <thead>
                  <tr><th>手机</th><th>平台</th><th>内容主题</th><th>状态</th><th>操作</th></tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <td>{phoneLabel(item.accountSlot)}</td>
                      <td>{item.platformName} · 账号 {item.accountSlot}</td>
                      <td>{item.title}</td>
                      <td><StatusPill status={item.status} /></td>
                      <td><Link className="link" to={`/items/${item.id}`}>编辑</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      ) : null}
    </Page>
  )
}
