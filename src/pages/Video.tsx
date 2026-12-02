import { useState } from 'react'
import { Link } from 'react-router-dom'
import { phoneLabel } from '../../shared/catalog'
import type { ContentItem, ItemSummary } from '../../shared/types'
import { api } from '../api'
import { ContractNote } from '../contract'
import { ErrorNote, Notice, Page, useDate, useGet } from '../ui'

export function VideoPage() {
  const { date } = useDate()
  const batch = useGet<ItemSummary[]>(`/api/batch?date=${date}`)
  const [picked, setPicked] = useState<number | null>(null)
  const [seconds, setSeconds] = useState(24)
  const [message, setMessage] = useState('')
  const id = picked ?? batch.data?.[0]?.id ?? null
  const item = useGet<ContentItem>(id ? `/api/items/${id}` : null)
  const plan = item.data?.videoPlan

  async function renderClip() {
    const result = await api<{ state: string; detail: string }>('/api/reserved/render', {
      method: 'POST',
      body: JSON.stringify({ itemId: id, seconds }),
    })
    setMessage(`${result.state}。${result.detail}`)
  }

  return (
    <Page title="AI视频工作台" lede="本地分镜 · 15—60 秒 · 成片接口预留">
      <ContractNote id="render" />
      {batch.loading ? <p className="muted">读取中…</p> : null}
      {batch.error ? <ErrorNote>{batch.error}</ErrorNote> : null}
      <div className="split">
        <ul className="queue">
          {(batch.data ?? []).map((row) => (
            <li key={row.id}>
              <button type="button" className={row.id === id ? 'on' : ''} onClick={() => { setPicked(row.id); setMessage('') }}>
                <b>{phoneLabel(row.accountSlot)} · {row.platformName}账号 {row.accountSlot}</b>
                <span>{row.title}</span>
              </button>
            </li>
          ))}
        </ul>
        {plan && item.data ? (
          <div className="stack">
            <section className="panel">
              <div className="row-between">
                <h2>{item.data.title}</h2>
                <span className="tag off">未接</span>
              </div>
              <p className="kicker">本地 · {plan.durationSec}s · {plan.ffmpeg.reason}</p>
              <dl className="facts">
                <div><dt>滤镜</dt><dd>{plan.style.filter}</dd></div>
                <div><dt>色彩</dt><dd>{plan.style.color}</dd></div>
                <div><dt>尺寸</dt><dd>{plan.style.size}</dd></div>
                <div><dt>风格</dt><dd>{plan.style.note}</dd></div>
              </dl>
              <h3>口播</h3>
              <p>{plan.voiceover}</p>
              <h3>衔接场景</h3>
              <p>{plan.bridges.join(' / ')}</p>
              <h3>镜头</h3>
              <ul className="shots">
                {plan.shots.map((shot) => (
                  <li key={shot.at}><strong>{shot.at}</strong> {shot.visual}<span>本地素材 · {shot.material}</span></li>
                ))}
              </ul>
              <p><Link to={`/items/${item.data.id}`}>打开稿件</Link></p>
            </section>
            <section className="panel">
              <h2>成片</h2>
              <label>
                秒数
                <input
                  type="number"
                  min={15}
                  max={60}
                  value={seconds}
                  onChange={(event) => setSeconds(Math.min(60, Math.max(15, Number(event.target.value) || 15)))}
                />
              </label>
              <button type="button" className="btn primary" onClick={() => renderClip().catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '编码失败'))}>
                编码成片
              </button>
              {message ? <Notice>{message}</Notice> : null}
            </section>
          </div>
        ) : null}
      </div>
    </Page>
  )
}
