import { Link } from 'react-router-dom'
import { Page, Panel } from '../ui'

const STEPS: Array<{ to: string; title: string; body: string }> = [
  { to: '/knowledge', title: '企业知识库检索', body: '维护事实与话术' },
  { to: '/batch', title: 'AI 选题与矩阵生成', body: '每日 30 套；本机可写 / 公开只读' },
  { to: '/batch', title: '员工确认或改稿', body: '编辑后本机下载' },
  { to: '/batch', title: '质量与合规预检', body: '编辑页规则检查' },
  { to: '/schedule', title: '排期与每日配额', body: '时段与上限' },
  { to: '/browser', title: '浏览器 / 人工发布', body: '预留；矩阵仍员工自发' },
  { to: '/ranks', title: '效果与排名登记', body: '手记；实时拉取未接' },
]

const LAYERS: Array<{ title: string; body: string }> = [
  { title: '前端', body: 'Vite + React · 运营中台布局' },
  { title: '本地 API', body: 'Express :8787，代理 /api' },
  { title: 'SQLite', body: '本机落盘；公开用内存只读' },
  { title: '预留接口', body: '模型 / 成片 / 浏览器 / 排名' },
  { title: '矩阵', body: '10 手机 × 3 平台 = 30 条' },
]

export function WorkflowPage() {
  return (
    <Page
      title="自动化工作流"
      lede="定时任务、内容生产、审核与发布的统一调度示意"
      actions={<Link className="btn alt" to="/batch">进入矩阵内容</Link>}
    >
      <Panel title="每日内容生产流程">
        <div className="flow-vert">
          {STEPS.map((step, index) => (
            <div key={`${step.title}-${index}`}>
              <Link className="node" to={step.to} style={{ display: 'block' }}>
                {index + 1}. {step.title}
                <div className="muted" style={{ marginTop: 6 }}>{step.body}</div>
              </Link>
              {index < STEPS.length - 1 ? <div className="arrow">↓</div> : null}
            </div>
          ))}
        </div>
      </Panel>

      <div className="spacer" />
      <Panel title="运行架构">
        <div className="grid3">
          {LAYERS.map((layer) => (
            <div key={layer.title} className="panel" style={{ margin: 0 }}>
              <div style={{ color: '#4677e9', fontSize: 24, marginBottom: 14 }}>▤</div>
              <h3>{layer.title}</h3>
              <div className="muted">{layer.body}</div>
            </div>
          ))}
        </div>
        <div className="note" style={{ marginTop: 16 }}>
          公开分享页为只读演示；完整可写版请本机执行 <code>npm run dev</code>。
        </div>
      </Panel>
    </Page>
  )
}
