import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { ITEM_STATUS } from '../shared/catalog'
import { api } from './api'

interface DateState {
  date: string
  today: string
  setDate: (value: string) => void
}

export const DateCtx = createContext<DateState | null>(null)

export function useDate(): DateState {
  const value = useContext(DateCtx)
  if (!value) throw new Error('日期还没准备好')
  return value
}

export function useGet<T>(path: string | null): {
  data: T | null
  error: string
  loading: boolean
  reload: () => void
  setData: (value: T) => void
} {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(Boolean(path))
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!path) return
    let alive = true
    setLoading(true)
    api<T>(path)
      .then((body) => {
        if (!alive) return
        setData(body)
        setError('')
        setLoading(false)
      })
      .catch((reason: unknown) => {
        if (!alive) return
        setError(reason instanceof Error ? reason.message : '加载失败')
        setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [path, tick])
  return { data, error, loading, reload: () => setTick((value) => value + 1), setData }
}

export function Page({
  title,
  lede,
  actions,
  children,
}: {
  title: string
  lede?: string
  actions?: ReactNode
  children: ReactNode
}) {
  useEffect(() => {
    document.title = `${title} · 内容工坊`
  }, [title])
  return (
    <section className="page">
      <header className="head">
        <div>
          <h1>{title}</h1>
          {lede ? <div className="muted">{lede}</div> : null}
        </div>
        {actions}
      </header>
      {children}
    </section>
  )
}

export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="panel">
      {title ? <h2>{title}</h2> : null}
      {children}
    </section>
  )
}

export function DateBar() {
  const { date, today, setDate } = useDate()
  return (
    <label className="datebar">
      日期
      <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      {date === today ? <span className="tag ok">今天</span> : <button type="button" className="btn alt" onClick={() => setDate(today)}>回到今天</button>}
    </label>
  )
}

const TAG: Record<string, string> = {
  ready: 'ok',
  edited: 'warn',
  published: 'ok',
  draft: 'off',
  待发布: 'warn',
  已发布: 'ok',
  已达上限: 'bad',
}

export function StatusPill({ status }: { status: string }) {
  const label = ITEM_STATUS[status] ?? status
  return <span className={`tag ${TAG[status] ?? 'off'}`}>{label}</span>
}

export function Prose({ text }: { text: string }) {
  return (
    <div className="prose">
      {text.split('\n').map((line, index) => {
        if (line.startsWith('## ')) return <h3 key={index}>{line.slice(3)}</h3>
        if (!line.trim()) return <div key={index} className="gap" />
        return <p key={index}>{line}</p>
      })}
    </div>
  )
}

export function beijing(value: string): string {
  if (!value) return ''
  return `${value.slice(0, 16).replace('T', ' ')} 北京时间`
}

export function Notice({ children }: { children: ReactNode }) {
  return <p className="toast">{children}</p>
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return <p className="error">{children}</p>
}
