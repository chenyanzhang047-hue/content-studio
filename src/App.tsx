import { useEffect, useMemo, useState } from 'react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { MetaInfo } from '../shared/types'
import { api } from './api'
import { isDemoMode } from './demo/client'
import { OPS_NAV, titleOf } from './ops/nav'
import { loadOps, saveOps } from './ops/demoStore'
import { BatchPage } from './pages/Batch'
import { BrowserPage } from './pages/Browser'
import { EditorPage } from './pages/Editor'
import { KnowledgePage } from './pages/Knowledge'
import { PatternsPage } from './pages/Patterns'
import { PublishPage } from './pages/Publish'
import { RanksPage } from './pages/Ranks'
import { SchedulePage } from './pages/Schedule'
import { VideoPage } from './pages/Video'
import { WorkflowPage } from './pages/Workflow'
import { EditPage, OpsPageRouter } from './pages/ops/SpecialPages'
import { DateCtx } from './ui'

function Shell({ readonly }: { readonly: boolean }) {
  const location = useLocation()
  const pageId = useMemo(() => {
    const path = location.pathname.replace(/^\//, '') || 'home'
    if (path.startsWith('items/') || path.startsWith('edit/')) return 'edit'
    if (path === 'batch') return 'matrix'
    if (path === 'workflow') return 'flow'
    if (path === 'patterns') return 'learn'
    if (path === 'video-workbench') return 'video'
    if (path === 'publish-board') return 'publish'
    if (['knowledge-api', 'ranks', 'browser', 'schedule'].includes(path)) return path
    return path.split('/')[0] || 'home'
  }, [location.pathname])

  const crumb = useMemo(() => {
    if (location.pathname.startsWith('/items/')) return '内容审核与编辑（本机 API）'
    if (location.pathname === '/knowledge-api') return '企业知识库（本机 API）'
    if (location.pathname === '/video-workbench') return 'AI视频工作台（本机 API）'
    if (location.pathname === '/publish-board') return '发布任务看板（本机 API）'
    if (location.pathname === '/ranks') return '排名登记中心（本机 API）'
    if (location.pathname === '/browser') return '浏览器发布（本机 API）'
    if (location.pathname === '/batch') return titleOf('matrix') + '（本机 API）'
    if (location.pathname === '/workflow') return titleOf('flow') + '（说明）'
    if (location.pathname === '/patterns') return titleOf('learn') + '（本机 API）'
    return titleOf(pageId === 'home' && location.pathname === '/' ? 'home' : pageId)
  }, [location.pathname, pageId])

  const [openGroups, setOpenGroups] = useState<Set<number>>(() => new Set([0, 3, 4]))
  const [brand, setBrand] = useState(() => loadOps().brand)

  useEffect(() => {
    const index = OPS_NAV.findIndex((g) => g.items.some((i) => i.id === pageId || (pageId === 'edit' && i.id === 'matrix')))
    if (index < 0) return
    setOpenGroups((prev) => {
      if (prev.has(index)) return prev
      const next = new Set(prev)
      next.add(index)
      return next
    })
  }, [pageId])

  function toggleGroup(index: number) {
    setOpenGroups((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  const running = loadOps().running

  return (
    <div className="app">
      <aside className="side">
        <NavLink to="/" className="logo" end>
          <span className="mark" aria-hidden>AI</span>
          <span>
            智能运营
            <span className="sub">{brand} · 内容工坊</span>
          </span>
        </NavLink>
        {OPS_NAV.map((group, index) => (
          <div key={group.title}>
            <button type="button" className="group groupbtn" onClick={() => toggleGroup(index)}>
              {group.title}
              <span>{openGroups.has(index) ? '⌄' : '›'}</span>
            </button>
            {openGroups.has(index)
              ? group.items.map((item) => (
                  <NavLink
                    key={item.id}
                    to={item.id === 'home' ? '/' : `/${item.id}`}
                    end={item.id === 'home'}
                    className={({ isActive }) => {
                      const active = isActive || (item.id === 'matrix' && (location.pathname.startsWith('/edit/') || location.pathname.startsWith('/items/') || location.pathname === '/batch'))
                      return active ? 'nav active' : 'nav'
                    }}
                  >
                    <span className="ico" aria-hidden>{item.icon}</span>
                    {item.title}
                  </NavLink>
                ))
              : null}
          </div>
        ))}
        <div className="group">本机 API</div>
        <NavLink to="/knowledge-api" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}><span className="ico">▷</span>知识库 API</NavLink>
        <NavLink to="/batch" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}><span className="ico">▦</span>今日内容 API</NavLink>
        <NavLink to="/video-workbench" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}><span className="ico">▦</span>视频工作台 API</NavLink>
        <NavLink to="/publish-board" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}><span className="ico">▤</span>发布看板 API</NavLink>
        <NavLink to="/ranks" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}><span className="ico">⌕</span>排名登记 API</NavLink>
        <NavLink to="/browser" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}><span className="ico">↗</span>浏览器发布 API</NavLink>
        <NavLink to="/patterns" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}><span className="ico">⌕</span>学习记录 API</NavLink>
        <NavLink to="/workflow" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}><span className="ico">▤</span>工作流说明</NavLink>
      </aside>
      <div className="main">
        <header className="top">
          <span className="crumb">工作空间 / {crumb}</span>
          <div className="right">
            <select
              value={brand}
              onChange={(e) => {
                const next = e.target.value
                setBrand(next)
                const s = loadOps()
                s.brand = next
                saveOps(s)
              }}
            >
              {['沙行记', '奇幻文旅', '奇幻营地'].map((x) => <option key={x}>{x}</option>)}
            </select>
            <span className={`tag ${running ? 'ok' : 'warn'}`}>{running ? '系统运行' : '系统暂停'}</span>
            <span className={`tag ${readonly ? 'warn' : 'ok'}`}>{readonly ? '只读演示' : '可写入'}</span>
          </div>
        </header>
        <main className="body">
          {readonly ? <p className="readonly-banner" role="status">公开只读演示 · 沙行记示例 / 运营中台原型数据 · 写入请本机 npm run dev</p> : null}
          <Routes>
            <Route path="/" element={<OpsPageRouter page="home" />} />
            <Route path="/edit/:id" element={<EditPage />} />
            <Route path="/items/:id" element={<EditorPage />} />
            <Route path="/batch" element={<BatchPage />} />
            <Route path="/workflow" element={<WorkflowPage />} />
            <Route path="/knowledge-api" element={<KnowledgePage />} />
            <Route path="/knowledge" element={<OpsPageRouter page="knowledge" />} />
            <Route path="/patterns" element={<PatternsPage />} />
            <Route path="/learn" element={<OpsPageRouter page="learn" />} />
            <Route path="/video-workbench" element={<VideoPage />} />
            <Route path="/publish-board" element={<PublishPage />} />
            <Route path="/schedule" element={<SchedulePage />} />
            <Route path="/ranks" element={<RanksPage />} />
            <Route path="/browser" element={<BrowserPage />} />
            {OPS_NAV.flatMap((g) => g.items).filter((i) => i.id !== 'home' && i.id !== 'knowledge' && i.id !== 'learn').map((item) => (
              <Route key={item.id} path={`/${item.id}`} element={<OpsPageRouter page={item.id} />} />
            ))}
            <Route path="/pubcalendar" element={<OpsPageRouter page="pubcalendar" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="foot">
          <span>● PC UI 原型 · 沙行记离线示例数据</span>
          <span>AI 智能运营中台　V2.0</span>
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
