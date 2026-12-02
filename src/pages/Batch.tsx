import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MATRIX, PHONE_COUNT, phoneLabel } from '../../shared/catalog'
import type { ItemSummary } from '../../shared/types'
import { api } from '../api'
import { ContractNote } from '../contract'
import { DateBar, ErrorNote, Notice, Page, Panel, StatusPill, useDate, useGet } from '../ui'

export function BatchPage() {
  const { date } = useDate()
  const { data, error, loading, reload } = useGet<ItemSummary[]>(`/api/batch?date=${date}`)
  const [platform, setPlatform] = useState('all')
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const items = (data ?? []).filter((item) => platform === 'all' || item.platformCode === platform)
  const ready = (data ?? []).filter((item) => item.status === 'ready').length
  const edited = (data ?? []).filter((item) => item.status === 'edited').length
  const published = (data ?? []).filter((item) => item.status === 'published').length

  async function generate() {
    if ((data?.length ?? 0) > 0 && !confirming) {
      setConfirming(true)
      return
    }
    setBusy(true)
    setMessage('')
    try {
      const result = await api<{ count: number }>('/api/batch/generate', {
        method: 'POST',
        body: JSON.stringify({ date, force: (data?.length ?? 0) > 0 }),
      })
      setMessage(`已生成 ${result.count} 条`)
      setConfirming(false)
      reload()
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : '生成失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page
      title="矩阵内容中心"
      lede="10 部手机 · 30 个账号 · 每日 30 套独立内容 · 人工发布"
      actions={(
        <div className="toolbar" style={{ margin: 0 }}>
          <DateBar />
          <button type="button" className="btn" disabled={busy} onClick={() => generate()}>
            {busy ? '生成中…' : confirming ? '确认覆盖' : (data?.length ?? 0) > 0 ? '模拟重算今日内容' : '模拟生成今日内容'}
          </button>
        </div>
      )}
    >
      <ContractNote id="llm" />
      <div className="cards">
        <div className="card"><div className="muted">每日计划</div><strong>30 套</strong><div className="muted">三个平台各 10 套</div></div>
        <div className="card"><div className="muted">可发布</div><strong>{ready}</strong><div className="muted">预检通过</div></div>
        <div className="card"><div className="muted">已改稿</div><strong>{edited}</strong><div className="muted">等待确认</div></div>
        <div className="card"><div className="muted">已发布</div><strong>{published}</strong><div className="muted">本地记账</div></div>
      </div>

      <Panel title="矩阵设备管理">
        <div className="devices">
          {Array.from({ length: PHONE_COUNT }, (_, index) => index + 1).map((slot) => (
            <div key={slot} className="device">
              <div className="phone-ico" />
              设备 {String(slot).padStart(2, '0')}
              <div className="dots">● ● ●</div>
              <div className="muted mini">3 个账号</div>
            </div>
          ))}
        </div>
      </Panel>

      <div className="spacer" />
      <Panel title="每日内容任务">
        <div className="tabs">
          <button type="button" className={platform === 'all' ? 'tab active' : 'tab'} onClick={() => setPlatform('all')}>全部</button>
          {MATRIX.map((item) => (
            <button key={item.code} type="button" className={platform === item.code ? 'tab active' : 'tab'} onClick={() => setPlatform(item.code)}>{item.name}</button>
          ))}
        </div>
        {message ? <Notice>{message}</Notice> : null}
        {loading ? <p className="muted">读取中…</p> : null}
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        {!loading && (data?.length ?? 0) === 0 ? <p className="empty">暂无批次，可点击右上角生成</p> : null}
        {(data?.length ?? 0) > 0 ? (
          <div className="tablewrap">
            <table>
              <thead>
                <tr><th>编号</th><th>平台</th><th>账号</th><th>内容主题</th><th>状态</th><th>操作</th></tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>{String(item.id).padStart(2, '0')}</td>
                    <td>{item.platformName}</td>
                    <td>{phoneLabel(item.accountSlot)} · 账号 {item.accountSlot}</td>
                    <td>{item.title}<div className="mini">{item.secondaryTitle}</div></td>
                    <td><StatusPill status={item.status} /></td>
                    <td><Link className="link" to={`/items/${item.id}`}>编辑</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Panel>
    </Page>
  )
}
