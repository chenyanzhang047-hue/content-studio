import { useEffect, useState } from 'react'
import type { PlatformInfo } from '../../shared/types'
import { api } from '../api'
import { ErrorNote, Notice, Page, useDate, useGet } from '../ui'

function clustered(times: string[]): boolean {
  const minutes = times
    .map((time) => {
      const [hour, minute] = time.split(':').map(Number)
      return hour * 60 + minute
    })
    .sort((a, b) => a - b)
  return minutes.some((value, index) => index > 0 && value - minutes[index - 1] < 30)
}

function nextTime(times: string[]): string {
  if (!times.length) return '12:00'
  const [hour, minute] = times[times.length - 1].split(':').map(Number)
  const total = (hour * 60 + minute + 90) % (24 * 60)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export function SchedulePage() {
  const { date } = useDate()
  const { data, error, loading, reload } = useGet<PlatformInfo[]>(`/api/platforms?date=${date}`)
  const [drafts, setDrafts] = useState<Record<string, { dailyCap: number; times: string[] }>>({})
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!data) return
    const next: Record<string, { dailyCap: number; times: string[] }> = {}
    for (const platform of data) next[platform.code] = { dailyCap: platform.dailyCap, times: [...platform.times] }
    setDrafts(next)
  }, [data])

  async function save(code: string) {
    const draft = drafts[code]
    const result = await api<{ warning: string | null }>(`/api/platforms/${code}`, {
      method: 'PUT',
      body: JSON.stringify(draft),
    })
    setMessage(result.warning ? `已保存。${result.warning}` : '已保存')
    reload()
  }

  async function toggleRule(id: number, enabled: boolean) {
    await api(`/api/rules/${id}`, { method: 'PUT', body: JSON.stringify({ enabled }) })
    reload()
  }

  return (
    <Page title="发布配额计划" lede="每日上限、发布时间与平台规则">
      {loading ? <p className="muted">读取中…</p> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {message ? <Notice>{message}</Notice> : null}
      <div className="platform-grid">
        {(data ?? []).map((platform) => {
          const draft = drafts[platform.code] ?? { dailyCap: platform.dailyCap, times: platform.times }
          return (
            <section key={platform.code} className="panel">
              <div className="row-between">
                <h2>{platform.name}</h2>
                <span className="pill draft">{platform.tier === 'matrix' ? '矩阵' : '目录'}</span>
              </div>
              <p className="muted">今日 {platform.publishedToday} · 剩 {platform.remaining}</p>
              <label>
                每日上限
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={draft.dailyCap}
                  onChange={(event) => setDrafts({ ...drafts, [platform.code]: { ...draft, dailyCap: Number(event.target.value) } })}
                />
              </label>
              <div className="times">
                {draft.times.map((time, index) => (
                  <div key={`${platform.code}-${index}`} className="time-row">
                    <input
                      type="time"
                      value={time}
                      onChange={(event) => {
                        const times = [...draft.times]
                        times[index] = event.target.value
                        setDrafts({ ...drafts, [platform.code]: { ...draft, times } })
                      }}
                    />
                    <button
                      type="button"
                      className="btn alt"
                      disabled={draft.times.length <= 1}
                      onClick={() => setDrafts({ ...drafts, [platform.code]: { ...draft, times: draft.times.filter((_, item) => item !== index) } })}
                    >
                      移除
                    </button>
                  </div>
                ))}
              </div>
              {clustered(draft.times) ? <p className="error">间隔不足 30 分钟</p> : null}
              <div className="button-row">
                <button type="button" className="btn alt" onClick={() => setDrafts({ ...drafts, [platform.code]: { ...draft, times: [...draft.times, nextTime(draft.times)] } })}>加时间</button>
                <button type="button" className="btn primary" onClick={() => save(platform.code).catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '保存失败'))}>保存</button>
              </div>
              {platform.rules.length ? (
                <ul className="rules">
                  {platform.rules.map((rule) => (
                    <li key={rule.id}>
                      <label>
                        <input type="checkbox" checked={rule.enabled} onChange={(event) => toggleRule(rule.id, event.target.checked).catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '规则开关失败'))} />
                        <span><strong>{rule.name}</strong><em>{rule.description}</em></span>
                      </label>
                    </li>
                  ))}
                </ul>
              ) : <p className="muted">无规则</p>}
            </section>
          )
        })}
      </div>
    </Page>
  )
}
