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
    setMessage(result.warning ? `已保存。${result.warning}` : '已保存配额和时间。未发布的行会改用新时间。')
    reload()
  }

  async function toggleRule(id: number, enabled: boolean) {
    await api(`/api/rules/${id}`, { method: 'PUT', body: JSON.stringify({ enabled }) })
    reload()
  }

  return (
    <Page title="排期配额" lede="每个平台有自己的每日上限和错开的时间。到量后看板不能再记账。名单里的平台都会出现，矩阵以外的不生成那 30 条稿。">
      {loading ? <p className="muted">正在读取…</p> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {message ? <Notice>{message}</Notice> : null}
      <div className="platform-grid">
        {(data ?? []).map((platform) => {
          const draft = drafts[platform.code] ?? { dailyCap: platform.dailyCap, times: platform.times }
          return (
            <section key={platform.code} className="card">
              <div className="row-between">
                <h2>{platform.name}</h2>
                <span className="pill draft">{platform.tier === 'matrix' ? '矩阵生成' : '仅目录'}</span>
              </div>
              <p className="muted">今日已记账 {platform.publishedToday}，还剩 {platform.remaining}</p>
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
                      className="btn ghost"
                      disabled={draft.times.length <= 1}
                      onClick={() => setDrafts({ ...drafts, [platform.code]: { ...draft, times: draft.times.filter((_, item) => item !== index) } })}
                    >
                      移除
                    </button>
                  </div>
                ))}
              </div>
              {clustered(draft.times) ? <p className="error">有两档相距不到 30 分钟。</p> : null}
              {platform.tier === 'matrix' && draft.times.length < 10 ? <p className="muted">建议 10 个时间，和账号一一对应。少了就会循环使用。</p> : null}
              <div className="button-row">
                <button type="button" className="btn ghost" onClick={() => setDrafts({ ...drafts, [platform.code]: { ...draft, times: [...draft.times, nextTime(draft.times)] } })}>加一个时间</button>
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
              ) : <p className="muted">这个平台不生成每日 30 条。规则接上之后会出现在这里。</p>}
            </section>
          )
        })}
      </div>
    </Page>
  )
}
