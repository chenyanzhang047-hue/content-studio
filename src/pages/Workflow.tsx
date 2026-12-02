import { Link } from 'react-router-dom'
import { Page } from '../ui'

const STEPS = [
  {
    to: '/knowledge',
    title: '知识库',
    body: '维护事实、话术与范围。改知识库不会自动改已有稿，需要再生成。',
  },
  {
    to: '/batch',
    title: '生成今日 30 条',
    body: '按小红书、视频号、抖音 × 10 部手机生成矩阵稿。本地可写；公开演示只读。',
  },
  {
    to: '/batch',
    title: '编辑与下载',
    body: '打开单条编辑标题、正文与关键词，下载 Markdown / 封面 / 压缩包。矩阵 30 条给员工本机下载后发布。',
  },
  {
    to: '/batch',
    title: '预检',
    body: '在编辑页做规则预检，通过后标为可发布。风险句会改写标题、正文或配图说明。',
  },
  {
    to: '/schedule',
    title: '排期与配额',
    body: '设置各平台时段与每日上限。发布看板按配额记账，不自动发到平台。',
  },
  {
    to: '/browser',
    title: '浏览器发布（预留）',
    body: '预留打开浏览器登录发布的流程。接口未接；矩阵账号仍由员工下载后自己发。',
  },
  {
    to: '/ranks',
    title: '排名登记',
    body: '手记关键词名次。实时抓取接口预留未接，不访问外网。',
  },
]

const LAYERS = [
  {
    title: '前端',
    body: 'Vite + React 页面：总览、知识库、今日内容、编辑、视频、排期、发布、排名与本页说明。',
  },
  {
    title: '本地 API',
    body: 'Express 监听 127.0.0.1:8787，由开发页代理 /api。公开分享页无此服务时走内嵌只读样例。',
  },
  {
    title: 'SQLite',
    body: '本地可写时落盘 data/studio.sqlite；公开演示用内存库，访客不能改写共享数据。',
  },
  {
    title: '预留接口',
    body: '模型出稿、成片编码、浏览器发布、实时排名四条均未接外网；现用本地模板与占位说明。',
  },
  {
    title: '矩阵账号',
    body: '10 部手机 × 小红书 / 视频号 / 抖音 = 每天 30 条。员工下载后自行发布，不做设备绑定。',
  },
]

export function WorkflowPage() {
  return (
    <Page
      title="工作流"
      lede="一张图看清怎么用，以及前后端怎么拼。白底竹叶青，说明页不改业务数据。"
    >
      <section className="card block">
        <h2>怎么操作</h2>
        <p className="muted">公开链接是只读演示；本机 <code>npm run dev</code> 才可写。矩阵 30 条始终走「员工下载后发布」。</p>
        <ol className="workflow-steps">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <span className="workflow-index">{index + 1}</span>
              <div>
                <Link to={step.to}>{step.title}</Link>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="card block">
        <h2>只读 vs 本机可写</h2>
        <div className="workflow-modes">
          <article>
            <h3>公开只读</h3>
            <p>分享页浏览样例。写操作关闭，使用内嵌演示数据，不能改知识库或发布状态。</p>
          </article>
          <article>
            <h3>本机可写</h3>
            <p>
              <code>CONTENT_STUDIO_WRITABLE=1</code>（<code>npm run dev</code> 已带）。数据在本机 SQLite，可生成、编辑、下载与记账。
            </p>
          </article>
        </div>
      </section>

      <section className="card block">
        <h2>架构</h2>
        <div className="workflow-arch">
          {LAYERS.map((layer) => (
            <article key={layer.title}>
              <h3>{layer.title}</h3>
              <p>{layer.body}</p>
            </article>
          ))}
        </div>
        <p className="muted workflow-foot">
          相关入口：
          <Link to="/knowledge">知识库</Link>
          <Link to="/batch">今日内容</Link>
          <Link to="/schedule">排期配额</Link>
          <Link to="/publish">发布看板</Link>
          <Link to="/browser">浏览器发布</Link>
          <Link to="/ranks">排名登记</Link>
          <Link to="/video">视频工作台</Link>
        </p>
      </section>
    </Page>
  )
}
