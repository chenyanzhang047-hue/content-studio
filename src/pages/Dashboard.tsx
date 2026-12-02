import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PHONE_COUNT, phoneLabel } from '../../shared/catalog'
import type { DashboardData } from '../../shared/types'
import { api } from '../api'
import { DateBar, ErrorNote, Notice, Page, StatusPill, useDate, useGet } from '../ui'

const GATES = [
  { name: 'llm', label: '模型出稿', detail: '约定在今日内容。', to: '/batch', body: {} },
  { name: 'render', label: '成片编码', detail: '约定在视频工作台。', to: '/video', body: { seconds: 20 } },
  { name: 'browser', label: '浏览器登录发布', detail: '约定在浏览器发布。', to: '/browser', body: {} },
  { name: 'ranks', label: '实时排名', detail: '约定在排名登记。', to: '/ranks', body: {} },
]

export function DashboardPage() {
  const { date } = useDate()
  const { data, error, loading } = useGet<DashboardData>(`/api/dashboard?date=${date}`)
  const [gateNote, setGateNote] = useState('')

  async function probe(name: string, body: object) {
    const result = await api<{ state: string; detail: string }>(`/api/reserved/${name}`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    setGateNote(`${result.state}。${result.detail}`)
  }

  return (
    <Page
      title="总览"
      lede="今天这 30 条给 10 部手机上的小红书、视频号、抖音。改知识库不会自动改已有稿。"
      actions={<DateBar />}
    >
      {loading ? <p className="muted">正在读取…</p> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {data ? (
        <>
          <div className="stats">
            <article><span>今日条目</span><strong>{data.total}</strong></article>
            <article><span>已修改</span><strong>{data.edited}</strong></article>
            <article><span>可发布</span><strong>{data.ready}</strong></article>
            <article><span>已发布</span><strong>{data.published}</strong></article>
          </div>
          <div className="quota-row">
            {data.platforms.map((item) => (
              <article key={item.code} className={item.capped ? 'quota capped' : 'quota'}>
                <span>{item.name}</span>
                <strong>{item.published}/{item.dailyCap}</strong>
                <div className="meter"><i style={{ width: `${item.dailyCap ? Math.min(100, (item.published / item.dailyCap) * 100) : 0}%` }} /></div>
                <span>{item.capped ? '已达上限' : `还可记账 ${item.remaining}`}</span>
              </article>
            ))}
          </div>
          <section className="card block">
            <h2>10 部手机 · 30 个账号</h2>
            <p className="muted">每部手机各登一个小红书、一个视频号、一个抖音。每天一条，员工改完自己下载。</p>
            <div className="phone-grid">
              {Array.from({ length: PHONE_COUNT }, (_, index) => index + 1).map((slot) => (
                <div key={slot} className="phone">
                  <strong>{phoneLabel(slot)}</strong>
                  <span>小红书账号 {slot}</span>
                  <span>视频号账号 {slot}</span>
                  <span>抖音账号 {slot}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="card block">
            <div className="row-between">
              <h2>预留接口</h2>
              <span className="pill off">接口未接</span>
            </div>
            <div className="gate-grid">
              {GATES.map((gate) => (
                <div key={gate.name}>
                  <strong>{gate.label}</strong>
                  <p className="muted">{gate.detail} <Link to={gate.to}>打开</Link></p>
                  <button type="button" className="btn" onClick={() => probe(gate.name, gate.body).catch((reason: unknown) => setGateNote(reason instanceof Error ? reason.message : '调用失败'))}>
                    试调用
                  </button>
                </div>
              ))}
            </div>
            {gateNote ? <Notice>{gateNote}</Notice> : null}
          </section>
          <div className="table-wrap block">
            <table>
              <thead>
                <tr><th>手机</th><th>平台</th><th>标题</th><th>状态</th></tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td>{phoneLabel(item.accountSlot)}</td>
                    <td>{item.platformName} · 账号 {item.accountSlot}</td>
                    <td><Link to={`/items/${item.id}`}>{item.title}</Link></td>
                    <td><StatusPill status={item.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </Page>
  )
}
