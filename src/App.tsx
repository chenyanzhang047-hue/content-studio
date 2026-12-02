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
      { to: '/', label: '运营总览', icon: '◇', end: true },
      { to: '/workflow', label: '自动化工作流', icon: '▤' },
      { to: '/batch', label: '矩阵内容中心', icon: '▦' },
    ],
  },
  {
    title: '企业知识与资产',
    items: [
      { to: '/knowledge', label: '企业知识库', icon: '▷' },
      { to: '/patterns', label: 'AI反馈学习', icon: '⌕' },
    ],
  },
  {
    title: '制作与全媒体分发',
    items: [
      { to: '/video', label: 'AI视频工作台', icon: '▦' },
      { to: '/schedule', label: '发布配额计划', icon: '◇' },
      { to: '/publish', label: '发布任务看板', icon: '▤' },
      { to: '/browser', label: '浏览器发布', icon: '↗' },
    ],
  },
  {
    title: 'SEO / GEO 监测',
    items: [{ to: '/ranks', label: '排名登记中心', icon: '⌕' }],
  },
]

const PAGE_TITLES: { match: (path: string) => boolean; title: string }[] = [
  { match: (p) => p === '/', title: '运营总览' },
  { match: (p) => p.startsWith('/workflow'), title: '自动化工作流' },
  { match: (p) => p.startsWith('/knowledge'), title: '企业知识库' },
  { match: (p) => p.startsWith('/batch'), title: '矩阵内容中心' },
  { match: (p) => p.startsWith('/items/'), title: '内容审核与编辑' },
  { match: (p) => p.startsWith('/video'), title: 'AI视频工作台' },
  { match: (p) => p.startsWith('/patterns'), title: 'AI反馈学习' },
  { match: (p) => p.startsWith('/schedule'), title: '发布配额计划' },
  { match: (p) => p.startsWith('/publish'), title: '发布任务看板' },
  { match: (p) => p.startsWith('/browser'), title: '浏览器发布' },
  { match: (p) => p.startsWith('/ranks'), title: '排名登记中心' },
]

function groupIndexForPath(pathname: string): number {
  if (pathname.startsWith('/items/')) return 0
  return NAV_GROUPS.findIndex((group) =>
    group.items.some((item) => (item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`))),
  )
}

function Shell({ readonly }: { readonly: boolean }) {
  const location = useLocation()
  const pageTitle = useMemo(() => {
    return PAGE_TITLES.find((entry) => entry.match(location.pathname))?.title ?? '运营总览'
  }, [location.pathname])
  const [openGroups, setOpenGroups] = useState<Set<number>>(() => new Set([0, 2]))

  useEffect(() => {
    const index = groupIndexForPath(location.pathname)
    if (index < 0) return
    setOpenGroups((prev) => {
      if (prev.has(index)) return prev
      const next = new Set(prev)
      next.add(index)
      return next
    })
  }, [location.pathname])

  function toggleGroup(index: number) {
    setOpenGroups((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  return (
    <div className="app">
      <aside className="side">
        <NavLink to="/" className="logo" end>
          <span className="mark" aria-hidden>沙</span>
          <span>
            内容工坊
            <span className="sub">{readonly ? '沙行记 · 只读演示' : '沙行记 · 本地工作室'}</span>
          </span>
        </NavLink>
        {NAV_GROUPS.map((group, index) => (
          <div key={group.title}>
            <button type="button" className="group groupbtn" onClick={() => toggleGroup(index)}>
              {group.title}
              <span>{openGroups.has(index) ? '⌄' : '›'}</span>
            </button>
            {openGroups.has(index)
              ? group.items.map((item) => (
                  <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
                    <span className="ico" aria-hidden>{item.icon}</span>
                    {item.label}
                  </NavLink>
                ))
              : null}
          </div>
        ))}
      </aside>
      <div className="main">
        <header className="top">
          <span className="crumb">工作空间 / {pageTitle}</span>
          <div className="right">
            <span className="tag">{readonly ? '沙行记' : '沙行记 · 可写'}</span>
            <span className={`tag ${readonly ? 'warn' : 'ok'}`}>{readonly ? '系统只读' : '系统可写'}</span>
          </div>
        </header>
        <main className="body">
          {readonly ? <p className="readonly-banner" role="status">公开只读演示 · 沙行记示例数据 · 写入请本机 npm run dev</p> : null}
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
        <footer className="foot">
          <span>● PC UI · 沙行记离线示例数据</span>
          <span>AI 智能运营中台布局　V2.0</span>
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
