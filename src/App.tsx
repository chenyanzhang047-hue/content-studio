import { useEffect, useMemo, useState } from 'react'
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import type { MetaInfo } from '../shared/types'
import { api } from './api'
import { isDemoMode } from './demo/client'
import { BatchPage } from './pages/Batch'
import { BrowserPage } from './pages/Browser'
import { DashboardPage } from './pages/Dashboard'
import { EditorPage } from './pages/Editor'
import { KnowledgePage } from './pages/Knowledge'
import { PatternsPage } from './pages/Patterns'
import { PublishPage } from './pages/Publish'
import { RanksPage } from './pages/Ranks'
import { SchedulePage } from './pages/Schedule'
import { VideoPage } from './pages/Video'
import { WorkflowPage } from './pages/Workflow'
import { DateCtx } from './ui'

const NAV_GROUPS: { title: string; items: { to: string; label: string; icon: string; end?: boolean }[] }[] = [
  {
    title: '内容运营',
    items: [
      { to: '/', label: '总览', icon: '◇', end: true },
      { to: '/workflow', label: '工作流', icon: '▤' },
      { to: '/batch', label: '今日内容', icon: '▦' },
    ],
  },
  {
    title: '知识与学习',
    items: [
      { to: '/knowledge', label: '知识库', icon: '▷' },
      { to: '/patterns', label: '学习记录', icon: '⌕' },
    ],
  },
  {
    title: '制作与发布',
    items: [
      { to: '/video', label: '视频工作台', icon: '▦' },
      { to: '/schedule', label: '排期配额', icon: '◇' },
      { to: '/publish', label: '发布看板', icon: '▤' },
      { to: '/browser', label: '浏览器发布', icon: '↗' },
    ],
  },
  {
    title: '监测',
    items: [{ to: '/ranks', label: '排名登记', icon: '⌕' }],
  },
]

const PAGE_TITLES: { match: (path: string) => boolean; title: string }[] = [
  { match: (p) => p === '/', title: '总览' },
  { match: (p) => p.startsWith('/workflow'), title: '工作流' },
  { match: (p) => p.startsWith('/knowledge'), title: '知识库' },
  { match: (p) => p.startsWith('/batch'), title: '今日内容' },
  { match: (p) => p.startsWith('/items/'), title: '内容编辑' },
  { match: (p) => p.startsWith('/video'), title: '视频工作台' },
  { match: (p) => p.startsWith('/patterns'), title: '学习记录' },
  { match: (p) => p.startsWith('/schedule'), title: '排期配额' },
  { match: (p) => p.startsWith('/publish'), title: '发布看板' },
  { match: (p) => p.startsWith('/browser'), title: '浏览器发布' },
  { match: (p) => p.startsWith('/ranks'), title: '排名登记' },
]

function Shell({ readonly }: { readonly: boolean }) {
  const location = useLocation()
  const pageTitle = useMemo(() => {
    return PAGE_TITLES.find((entry) => entry.match(location.pathname))?.title ?? '总览'
  }, [location.pathname])

  return (
    <div className="app">
      <aside className="sidebar">
        <NavLink to="/" className="brand" end>
          <span className="brand-mark" aria-hidden>沙</span>
          <span>
            <strong>内容工坊</strong>
            <span>{readonly ? '沙行记 · 只读演示' : '沙行记 · 本地后台'}</span>
          </span>
        </NavLink>
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="nav-group">{group.title}</div>
            <nav>
              {group.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end}>
                  <span className="nav-ico" aria-hidden>{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        ))}
      </aside>
      <div className="shell-main">
        <header className="topbar">
          <span className="crumb">工作空间 / {pageTitle}</span>
          <div className="top-right">
            <span className={`pill ${readonly ? 'wait' : 'ok'}`}>{readonly ? '只读演示' : '可写入'}</span>
          </div>
        </header>
        <main className="body-scroll">
          {readonly ? <p className="readonly-banner" role="status">只读演示 · 沙行记示例数据</p> : null}
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/workflow" element={<WorkflowPage />} />
            <Route path="/knowledge" element={<KnowledgePage />} />
            <Route path="/batch" element={<BatchPage />} />
            <Route path="/items/:id" element={<EditorPage />} />
            <Route path="/video" element={<VideoPage />} />
            <Route path="/patterns" element={<PatternsPage />} />
            <Route path="/schedule" element={<SchedulePage />} />
            <Route path="/publish" element={<PublishPage />} />
            <Route path="/browser" element={<BrowserPage />} />
            <Route path="/ranks" element={<RanksPage />} />
            <Route path="*" element={<DashboardPage />} />
          </Routes>
        </main>
        <footer className="shell-foot">
          <span>● 内容工坊 · 沙行记演示数据</span>
          <span>AI 运营中台布局 · V2</span>
        </footer>
      </div>
    </div>
  )
}

export function App() {
  const [today, setToday] = useState('')
  const [date, setDate] = useState('')
  const [readonly, setReadonly] = useState(true)
  useEffect(() => {
    api<MetaInfo>('/api/meta')
      .then((meta) => {
        setToday(meta.today)
        setDate((current) => current || meta.today)
        setReadonly(Boolean(meta.readonly) || isDemoMode())
      })
      .catch(() => {
        setReadonly(true)
        setToday('2026-12-02')
        setDate('2026-12-02')
      })
  }, [])
  if (!date) return <p className="boot">正在连接…</p>
  return (
    <DateCtx.Provider value={{ date, today, setDate }}>
      <BrowserRouter>
        <Shell readonly={readonly} />
      </BrowserRouter>
    </DateCtx.Provider>
  )
}
