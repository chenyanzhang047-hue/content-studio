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
    <Page title="视频工作台" lede="素材来自本地。单条 15–60 秒，不能超过 60 秒。成片编码还没接，这里只排分镜、口播、衔接和风格。">
      <ContractNote id="render" />
      {batch.loading ? <p className="muted">正在读取…</p> : null}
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
            <section className="card">
              <div className="row-between">
                <h2>{item.data.title}</h2>
                <span className="pill off">接口未接</span>
              </div>
              <p className="kicker">来源：本地素材 · 方案 {plan.durationSec} 秒 · {plan.ffmpeg.reason}</p>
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
              <p><Link to={`/items/${item.data.id}`}>去稿件里改标题和正文</Link></p>
            </section>
            <section className="card">
              <h2>AI 补镜头</h2>
              <p className="muted">按任务补一段素材，仍然落在 15–60 秒里。这一步不会出片。</p>
              <label>
                时长（秒）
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
