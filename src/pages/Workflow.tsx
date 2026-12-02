import { Link } from 'react-router-dom'
import { Page } from '../ui'

const STEPS: Array<{ to: string; title: string; body: string }> = [
  { to: '/knowledge', title: '知识库', body: '维护事实与话术' },
  { to: '/batch', title: '生成 30 条', body: '矩阵稿；本机可写 / 公开只读' },
  { to: '/batch', title: '编辑下载', body: '改稿后本机下载' },
  { to: '/batch', title: '预检', body: '编辑页规则检查' },
  { to: '/schedule', title: '排期配额', body: '时段与每日上限' },
  { to: '/browser', title: '浏览器发布', body: '预留；矩阵仍员工自发' },
  { to: '/ranks', title: '排名登记', body: '手记；实时拉取未接' },
]

const LAYERS: Array<{ title: string; body: string }> = [
  { title: '前端', body: 'Vite + React' },
  { title: '本地 API', body: 'Express :8787，代理 /api' },
  { title: 'SQLite', body: '本机落盘；公开用内存只读' },
  { title: '预留接口', body: '模型 / 成片 / 浏览器 / 排名' },
  { title: '矩阵', body: '10 手机 × 3 平台 = 30 条' },
]

export function WorkflowPage() {
  return (
    <Page title="工作流">
      <section className="card block">
        <h2>操作</h2>
        <ul className="brief-list">
          {STEPS.map((step, index) => (
            <li key={`${step.title}-${index}`}>
              <Link to={step.to}>{index + 1}. {step.title}</Link>
              <span>{step.body}</span>
            </li>
          ))}
        </ul>
        <ul className="brief-list compact">
          <li><span>公开只读</span><span>样例浏览，不可写</span></li>
          <li><span>本机可写</span><span><code>npm run dev</code></span></li>
        </ul>
      </section>

      <section className="card block">
        <h2>架构</h2>
        <ul className="brief-list">
          {LAYERS.map((layer) => (
            <li key={layer.title}>
              <strong>{layer.title}</strong>
              <span>{layer.body}</span>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  )
}
