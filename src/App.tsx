import { useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import type { MetaInfo } from '../shared/types'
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
import { DateCtx } from './ui'

const NAV = [
  { to: '/', label: '总览', end: true },
  { to: '/knowledge', label: '知识库' },
  { to: '/batch', label: '今日内容' },
  { to: '/video', label: '视频工作台' },
  { to: '/patterns', label: '学习记录' },
  { to: '/schedule', label: '排期配额' },
  { to: '/publish', label: '发布看板' },
  { to: '/browser', label: '浏览器发布' },
  { to: '/ranks', label: '排名登记' },
]

function Shell() {
  return (
    <div className="app">
      <aside className="sidebar">
        <NavLink to="/" className="brand" end>
          <strong>内容工坊</strong>
          <span>本地内容后台</span>
        </NavLink>
        <nav>
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>{item.label}</NavLink>
          ))}
        </nav>
        <p className="aside-note">30 条矩阵稿由员工下载后发布。模型、成片、登录和实时排名都还没接。</p>
      </aside>
      <main>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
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
  useEffect(() => {
    fetch('/api/meta')
      .then((response) => response.json())
      .then((meta: MetaInfo) => {
        setToday(meta.today)
        setDate((current) => current || meta.today)
      })
  }, [])
  if (!date) return <p className="boot">正在连接本地数据…</p>
  return (
    <DateCtx.Provider value={{ date, today, setDate }}>
      <BrowserRouter>
        <Shell />
      </BrowserRouter>
    </DateCtx.Provider>
  )
}
