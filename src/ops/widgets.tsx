import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function OpsHead({
  title,
  lede,
  actions,
}: {
  title: string
  lede?: string
  actions?: ReactNode
}) {
  return (
    <div className="head">
      <div>
        <h1>{title}</h1>
        {lede ? <div className="muted">{lede}</div> : null}
      </div>
      {actions}
    </div>
  )
}

export function OpsPanel({ title, children, style }: { title?: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <section className="panel" style={style}>
      {title ? <h2>{title}</h2> : null}
      {children}
    </section>
  )
}

export function OpsCards({ items }: { items: [string, string | number, string][] }) {
  return (
    <div className="cards">
      {items.map(([label, value, hint]) => (
        <div key={label} className="card">
          <div className="muted">{label}</div>
          <strong>{value}</strong>
          <div className="muted">{hint}</div>
        </div>
      ))}
    </div>
  )
}

export function OpsBar({ label, value, text }: { label: string; value: number; text?: string }) {
  const width = Math.max(0, Math.min(100, value))
  return (
    <>
      <div className="line"><span>{label}</span><b>{text ?? `${Math.round(width)}%`}</b></div>
      <div className="progress"><i style={{ width: `${width}%` }} /></div>
    </>
  )
}

export function OpsTag({ children, tone = '' }: { children: ReactNode; tone?: string }) {
  return <span className={`tag ${tone}`}>{children}</span>
}

export function OpsNote({ children }: { children: ReactNode }) {
  return <div className="note">{children}</div>
}

export function OpsToast({ children }: { children: ReactNode }) {
  return <div className="toast">{children}</div>
}

export function OpsChart() {
  return (
    <svg className="chart" viewBox="0 0 520 220" preserveAspectRatio="none" style={{ width: '100%', height: 220 }}>
      <defs>
        <linearGradient id="opsGrad" x2="0" y2="1">
          <stop stopColor="#4879ec" stopOpacity="0.20" />
          <stop offset="1" stopColor="#4879ec" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[25, 65, 105, 145, 185].map((y) => (
        <line key={y} x1="16" x2="510" y1={y} y2={y} stroke="#e5eaf1" strokeDasharray="4 5" />
      ))}
      <path d="M16 167 L97 126 L179 147 L260 76 L342 94 L423 38 L510 10 L510 185 L16 185Z" fill="url(#opsGrad)" />
      <path d="M16 167 L97 126 L179 147 L260 76 L342 94 L423 38 L510 10" fill="none" stroke="#4775e6" strokeWidth="3" />
      <path d="M16 184 L97 166 L179 175 L260 136 L342 123 L423 93 L510 70" fill="none" stroke="#29a58a" strokeWidth="2.5" />
      {['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map((label, i) => (
        <text key={label} x={16 + i * 81} y="211" fontSize="12" fill="#8997a9">{label}</text>
      ))}
    </svg>
  )
}

export function OpsTable({ headers, rows }: { headers: ReactNode[]; rows: ReactNode[][] }) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>{headers.map((h, i) => <th key={i}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function OpsSplit({ a, b, equal = false }: { a: ReactNode; b: ReactNode; equal?: boolean }) {
  return <div className={`split ${equal ? 'equal' : ''}`}>{a}{b}</div>
}

export function OpsLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link className="link" to={to}>{children}</Link>
}

export function downloadText(name: string, text: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
