import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MATRIX, phoneLabel } from '../../shared/catalog'
import type { ItemSummary } from '../../shared/types'
import { api } from '../api'
import { ContractNote } from '../contract'
import { DateBar, ErrorNote, Notice, Page, StatusPill, useDate, useGet } from '../ui'

export function BatchPage() {
  const { date } = useDate()
  const { data, error, loading, reload } = useGet<ItemSummary[]>(`/api/batch?date=${date}`)
  const [platform, setPlatform] = useState('all')
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const items = (data ?? []).filter((item) => platform === 'all' || item.platformCode === platform)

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
      setMessage(`已生成 ${result.count} 条。学习记录仍保留，并写进了新的提示上下文。`)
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
      title="今日内容"
      lede="10 部手机，小红书、视频号、抖音各 10 个账号，一共 30 条。标题里有关键词，正文里也会出现。员工改完再下载。"
      actions={<DateBar />}
    >
      <ContractNote id="llm" />
      <div className="toolbar">
        <div className="chips">
          <button type="button" className={platform === 'all' ? 'chip on' : 'chip'} onClick={() => setPlatform('all')}>全部</button>
          {MATRIX.map((item) => (
            <button key={item.code} type="button" className={platform === item.code ? 'chip on' : 'chip'} onClick={() => setPlatform(item.code)}>{item.name}</button>
          ))}
        </div>
        <button type="button" className="btn primary" disabled={busy} onClick={() => generate()}>
          {busy ? '正在按知识库生成…' : confirming ? '确认覆盖这一天' : (data?.length ?? 0) > 0 ? '按知识库重算' : '生成 30 条'}
        </button>
      </div>
      {message ? <Notice>{message}</Notice> : null}
      {loading ? <p className="muted">正在读取…</p> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {!loading && (data?.length ?? 0) === 0 ? <p className="empty">这一天还没有批次。</p> : null}
      <div className="card-list">
        {items.map((item) => (
          <Link key={item.id} to={`/items/${item.id}`} className="item-card">
            <div className="row-between">
              <span className="kicker">{phoneLabel(item.accountSlot)} · {item.platformName}账号 {item.accountSlot}</span>
              <StatusPill status={item.status} />
            </div>
            <h2>{item.title}</h2>
            <p>{item.secondaryTitle}</p>
            <p className="keywords">{item.keywords.join(' · ')}</p>
          </Link>
        ))}
      </div>
    </Page>
  )
}
