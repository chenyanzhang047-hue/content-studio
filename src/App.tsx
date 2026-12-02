import { useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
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

const NAV = [
  { to: '/', label: '总览', end: true },
  { to: '/workflow', label: '工作流' },
  { to: '/knowledge', label: '知识库' },
  { to: '/batch', label: '今日内容' },
  { to: '/video', label: '视频工作台' },
  { to: '/patterns', label: '学习记录' },
  { to: '/schedule', label: '排期配额' },
  { to: '/publish', label: '发布看板' },
  { to: '/browser', label: '浏览器发布' },
  { to: '/ranks', label: '排名登记' },
]

function Shell({ readonly }: { readonly: boolean }) {
  return (
    <div className="app">
      <aside className="sidebar">
        <NavLink to="/" className="brand" end>
          <strong>内容工坊</strong>
          <span>{readonly ? '公开只读演示' : '本地内容后台'}</span>
        </NavLink>
        <nav>
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>{item.label}</NavLink>
          ))}
        </nav>
        <p className="aside-note">
          {readonly
            ? '当前为公开只读演示：可浏览样例内容，不能改知识库或发布状态。'
            : '30 条矩阵稿由员工下载后发布。模型、成片、登录和实时排名都还没接。'}
        </p>
      </aside>
      <main>
        {readonly ? (
          <p className="readonly-banner" role="status">
            公开演示 · 只读。样例数据不会被访客改写。
          </p>
        ) : null}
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
