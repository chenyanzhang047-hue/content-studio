import { useEffect, useState, type ReactElement } from 'react'
import { Link, useParams } from 'react-router-dom'
import { titleOf } from '../../ops/nav'
import { useOps } from '../../ops/useOps'
import {
  OpsBar, OpsCards, OpsChart, OpsHead, OpsLink, OpsNote, OpsPanel, OpsSplit, OpsTable, OpsTag, OpsToast, downloadText,
} from '../../ops/widgets'
import { GenericPage } from './GenericPage'
import { SpecPage } from './SpecPage'

const P = ['小红书', '抖音', '视频号']

function taskText(t: { p: string; title: string; body: string; keywords: string; state: string; id: number }) {
  return `平台：${t.p}\n标题：${t.title}\n正文：${t.body}\n关键词：${t.keywords}\n状态：${t.state}\n（UI原型示例，不含视频图片）`
}

export function HomePage() {
  const { state, toast, notice } = useOps()
  const [llmNote, setLlmNote] = useState('')
  const [llmTag, setLlmTag] = useState<{ label: string; tone: string }>({ label: '出稿检测中', tone: 'off' })

  useEffect(() => {
    fetch('/api/meta')
      .then((r) => r.json())
      .then((meta: { llmMode?: string; llmConfigured?: boolean; llm?: string }) => {
        if (meta.llmMode === 'deepseek') setLlmTag({ label: `出稿：已接通 ${meta.llm || 'DeepSeek'}`, tone: 'ok' })
        else if (meta.llmMode === 'deepseek-readonly' || meta.llmConfigured) setLlmTag({ label: '出稿：已配置 · 只读回落', tone: 'warn' })
        else setLlmTag({ label: '出稿：本地模板回落', tone: 'off' })
      })
      .catch(() => setLlmTag({ label: '出稿：本地模板回落', tone: 'off' }))
  }, [])

  async function probeLlm() {
    try {
      const response = await fetch('/api/reserved/llm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          platform: '小红书',
          account: '沙行记-01',
          keywords: ['沙行记', '戈壁徒步', '敦煌'],
          geoConstraints: '不编造未提供事实',
          knowledgeEntries: ['沙行记是虚构的敦煌徒步团队品牌。'],
          learnedPatterns: [],
        }),
      })
      const result = await response.json() as { connected?: boolean; state?: string; detail?: string; draft?: { title?: string }; error?: string }
      if (!response.ok) throw new Error(result.error || '试调用失败')
      const draft = result.draft?.title ? ` 示例标题：${result.draft.title}` : ''
      setLlmNote(`${result.connected ? '已配置路径' : '回落路径'} · ${result.state}。${result.detail}${draft}`)
      notice(result.state || '已试调用模型出稿')
    } catch (error) {
      setLlmNote(error instanceof Error ? error.message : '试调用失败')
    }
  }

  return (
    <div>
      <OpsHead title="运营总览" lede="查看企业全部 AI 任务、内容产量及运营表现" actions={<Link className="btn" to="/video">＋ 新建任务</Link>} />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsCards items={[
        ['今日矩阵内容', '30 / 30', '目标：每日30套'],
        ['全媒体发布', '18', '模拟成功率 96.4%'],
        ['SEO 前十关键词', '126', '较上周 +18'],
        ['GEO 品牌提及率', '68.5%', '模拟采样结果'],
      ]} />
      <OpsSplit
        a={(
          <OpsPanel title="近7日运营趋势">
            <div className="muted">● 内容曝光　<span style={{ color: '#189879' }}>● 有效互动</span></div>
            <OpsChart />
          </OpsPanel>
        )}
        b={(
          <OpsPanel title="今日任务进度">
            <OpsBar label="小红书矩阵" value={100} text="10/10" />
            <OpsBar label="抖音矩阵" value={80} text="8/10" />
            <OpsBar label="视频号矩阵" value={60} text="6/10" />
            <OpsBar label="自动发布任务" value={75} text="18/24" />
          </OpsPanel>
        )}
      />
      <OpsSplit
        a={(
          <OpsPanel title="AI 今日运营建议">
            {[
              ['高价值选题', '增加企业戈壁徒步真实案例'],
              ['SEO 优化', '更新8个关键词专题页'],
              ['GEO 优化', '补充可验证的企业事实资料'],
            ].map((x) => (
              <div className="line" key={x[0]}>
                <div><h3>{x[0]}</h3><div className="muted">{x[1]}</div></div>
                <OpsTag tone="warn">待处理</OpsTag>
              </div>
            ))}
            <Link className="btn alt" to="/decision">进入决策中心</Link>
          </OpsPanel>
        )}
        b={(
          <OpsPanel title="系统运行状态">
            <div className="line">自动化引擎<OpsTag tone={state.running ? 'ok' : 'warn'}>{state.running ? '运行中' : '暂停'}</OpsTag></div>
            <div className="line">模型出稿<OpsTag tone={llmTag.tone}>{llmTag.label}</OpsTag></div>
            <OpsBar label="GPU 使用率" value={42} />
            <OpsBar label="CPU 使用率" value={28} />
            <OpsBar label="内存使用率" value={58} />
            <div className="toolbar">
              <button type="button" className="btn alt small" onClick={() => { void probeLlm() }}>试调用模型出稿</button>
              <Link className="btn alt" to="/hardware">查看算力详情</Link>
              <Link className="btn alt" to="/batch">今日内容 API</Link>
            </div>
            {llmNote ? <OpsNote>{llmNote}</OpsNote> : null}
          </OpsPanel>
        )}
      />
      <OpsPanel title="最近执行任务">
        <OpsTable
          headers={['任务', '类型', '执行节点', '状态', '操作']}
          rows={[
            ['企业团建宣传片', 'AI视频', 'GPU-01', <OpsTag>生成中</OpsTag>, <OpsLink to="/video">查看</OpsLink>],
            ['每日矩阵内容', '内容生产', '内容引擎', <OpsTag tone="ok">已完成</OpsTag>, <OpsLink to="/matrix">查看</OpsLink>],
            ['官网专题文章', '自动发布', 'Web-01', <OpsTag tone="warn">待确认</OpsTag>, <OpsLink to="/publish">查看</OpsLink>],
            ...state.jobs.map((j) => [j, '自定义任务', '本地队列', <OpsTag>原型已登记</OpsTag>, <OpsLink to="/video">查看</OpsLink>]),
          ]}
        />
      </OpsPanel>
      <OpsNote>
        本机正式矩阵数据也可打开 <Link to="/batch">今日内容 API 页</Link>。当前页为运营中台总览原型。
        <button type="button" className="link" style={{ marginLeft: 8 }} onClick={() => notice('已刷新示例数据，未访问外部平台。')}>刷新示意</button>
      </OpsNote>
    </div>
  )
}

export function MatrixPage() {
  const { state, update, toast, notice } = useOps()
  const [filter, setFilter] = useState('全部')
  const [query, setQuery] = useState('')
  const list = state.tasks.filter((t) => (filter === '全部' || t.p === filter) && (!query || t.title.includes(query)))
  return (
    <div>
      <OpsHead
        title="矩阵内容中心"
        lede="10部手机 · 30个账号 · 每日30套独立内容 · 人工发布"
        actions={<button type="button" className="btn" onClick={() => { update((s) => { s.tasks.forEach((t) => { if (t.state === '生成中') t.state = '待审核' }) }); notice('模拟任务已进入待审核状态。') }}>模拟生成今日内容</button>}
      />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsCards items={[
        ['每日计划', '30套', '三个平台各10套'],
        ['已确认', state.tasks.filter((t) => t.state === '已确认').length, '人工确认'],
        ['待审核', state.tasks.filter((t) => t.state === '待审核').length, '等待员工修改'],
        ['生成中', state.tasks.filter((t) => t.state === '生成中').length, 'AI任务队列'],
      ]} />
      <OpsPanel title="矩阵设备管理">
        <div className="devices">
          {Array.from({ length: 10 }, (_, i) => (
            <div className="device" key={i}>
              <div className="phone-ico" />
              设备 {i + 1}
              <div className="dots">● ● ●</div>
              <div className="muted mini">3个账号</div>
            </div>
          ))}
        </div>
      </OpsPanel>
      <div className="spacer" />
      <OpsPanel title="每日内容任务">
        <div className="tabs">
          {['全部', ...P].map((x) => (
            <button key={x} type="button" className={filter === x ? 'tab active' : 'tab'} onClick={() => setFilter(x)}>{x}</button>
          ))}
        </div>
        <div className="toolbar">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索主题" />
          <button type="button" className="btn alt" onClick={() => notice(`筛选：${query || '全部'}`)}>筛选</button>
          <button type="button" className="btn alt" onClick={() => downloadText('每日30套文案.txt', state.tasks.map(taskText).join('\n\n----------------\n\n'))}>导出全部文案</button>
          <Link className="btn alt" to="/batch">本机 API 批次</Link>
        </div>
        <OpsTable
          headers={['编号', '平台', '账号', '内容主题', '状态', '操作']}
          rows={list.map((t) => [
            String(t.id).padStart(2, '0'),
            t.p,
            `${t.p}-${1 + (t.id - 1) % 10}`,
            t.title,
            <OpsTag tone={t.state === '已确认' ? 'ok' : t.state === '待审核' ? 'warn' : ''}>{t.state}</OpsTag>,
            <>
              <Link className="link" to={`/edit/${t.id}`}>编辑</Link>
              <button type="button" className="link" onClick={() => downloadText(`内容-${t.id}.txt`, taskText(t))}>导出</button>
            </>,
          ])}
        />
      </OpsPanel>
    </div>
  )
}

export function EditPage() {
  const { id } = useParams()
  const selected = Number(id) || 1
  const { state, update, toast, notice } = useOps()
  const t = state.tasks.find((x) => x.id === selected) || state.tasks[0]
  const [title, setTitle] = useState(t.title)
  const [body, setBody] = useState(t.body)
  const [keywords, setKeywords] = useState(t.keywords)
  const [reason, setReason] = useState('优化表达')
  if (!t) return <OpsNote>未找到任务</OpsNote>
  return (
    <div>
      <OpsHead title="内容审核与编辑" lede={`${t.p} · 任务 ${t.id}`} actions={<Link className="btn alt" to="/matrix">返回列表</Link>} />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsSplit
        equal
        a={(
          <OpsPanel title="内容包预览">
            <div className="video-preview"><div>▷<br />视频预览占位</div></div>
            <div className="timeline"><span>片头</span><span>实拍</span><span>AI镜头</span><span>片尾</span></div>
            <OpsNote>未接入真实视频及图片文件。</OpsNote>
          </OpsPanel>
        )}
        b={(
          <OpsPanel title="编辑内容">
            <div className="field"><label>标题</label><input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div className="field"><label>正文</label><textarea rows={8} value={body} onChange={(e) => setBody(e.target.value)} /></div>
            <div className="field"><label>关键词</label><input value={keywords} onChange={(e) => setKeywords(e.target.value)} /></div>
            <div className="field">
              <label>修改原因</label>
              <select value={reason} onChange={(e) => setReason(e.target.value)}>
                {['优化表达', '事实修正', '关键词调整', '平台规则', '品牌风格'].map((x) => <option key={x}>{x}</option>)}
              </select>
            </div>
            <button
              type="button"
              className="btn"
              onClick={() => {
                update((s) => {
                  const row = s.tasks.find((x) => x.id === t.id)
                  if (!row) return
                  s.feedback.push({ p: row.p, before: row.title, after: title, reason })
                  Object.assign(row, { title, body, keywords, state: '已确认' })
                })
                notice('已保存内容，员工修改记录已同步至AI学习中心。')
              }}
            >
              保存并确认
            </button>
            {' '}
            <button type="button" className="btn alt" onClick={() => downloadText(`内容-${t.id}.txt`, taskText({ ...t, title, body, keywords }))}>导出文案</button>
          </OpsPanel>
        )}
      />
    </div>
  )
}

export function CommandPage() {
  const { update, toast, notice } = useOps()
  const [cmd, setCmd] = useState('为明天制作30套矩阵内容，重点宣传沙行记戈壁徒步，采用电影纪录片风格。')
  const [plan, setPlan] = useState<string[] | null>(null)
  return (
    <div>
      <OpsHead title="AI 智能指令中心" lede="用自然语言制定任务计划，统一调度所有工具" actions={<Link className="btn alt" to="/queue">任务队列</Link>} />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsSplit
        equal
        a={(
          <OpsPanel title="企业AI运营助理">
            <div className="field"><label>工作指令</label><textarea id="cmd" rows={7} value={cmd} onChange={(e) => setCmd(e.target.value)} /></div>
            <button type="button" className="btn" onClick={() => setPlan(['读取企业知识库', '制定选题与脚本', '配置模型与素材', '生成任务', '审核及员工确认'])}>拆解示例计划</button>
            {' '}
            <button
              type="button"
              className="btn alt"
              onClick={() => {
                update((s) => { s.queue.push({ name: cmd.slice(0, 40) || '指令任务', priority: '中', state: '等待中', node: '待分配' }) })
                notice('已登记模拟任务，可在AI任务调度中心查看。')
              }}
            >
              加入任务队列
            </button>
          </OpsPanel>
        )}
        b={(
          <OpsPanel title="执行权限">
            <div className="field">
              <label>自动化模式</label>
              <select defaultValue="人工确认后执行">
                {['人工确认后执行', '仅生成计划', '预授权范围执行'].map((x) => <option key={x}>{x}</option>)}
              </select>
            </div>
            {['知识库检索', '本地素材检索', '内容质量审核', '发布前人工确认'].map((t) => (
              <label className="check" key={t}><input type="checkbox" defaultChecked />{t}</label>
            ))}
            <OpsNote>此处仅生成模板计划，不执行真实AI调用。</OpsNote>
          </OpsPanel>
        )}
      />
      <OpsPanel title="任务执行计划">
        {plan ? (
          <>
            <div className="note">已按指令生成模板计划：{cmd}</div>
            {plan.map((x) => <div className="line" key={x}>{x}<OpsTag>待确认</OpsTag></div>)}
          </>
        ) : (
          ['检索企业知识', '制定内容选题', '匹配素材及分镜', '视频 / 图文生产', '合规与质量审核', '员工确认及下载'].map((x, i) => (
            <div className="line" key={x}><b>{i + 1}. {x}</b><OpsTag>待执行</OpsTag></div>
          ))
        )}
      </OpsPanel>
    </div>
  )
}

export function QueuePage() {
  const { state, update, toast, notice } = useOps()
  return (
    <div>
      <OpsHead title="AI任务调度中心" lede="优先级、并发、暂停、恢复及失败重试" actions={<Link className="btn" to="/command">新建指令</Link>} />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsCards items={[
        ['登记任务', state.queue.length, '本地原型'],
        ['等待中', state.queue.filter((x) => x.state === '等待中').length, '示例'],
        ['暂停', state.queue.filter((x) => x.state === '暂停').length, '示例'],
        ['已完成', state.queue.filter((x) => x.state === '已完成').length, '示例'],
      ]} />
      <OpsPanel title="任务队列">
        <OpsTable
          headers={['任务', '节点', '优先级', '状态', '操作']}
          rows={state.queue.map((x, i) => [
            x.name,
            x.node || '待分配',
            <select
              key={`p-${i}`}
              value={x.priority}
              onChange={(e) => update((s) => { s.queue[i].priority = e.target.value })}
            >
              {['高', '中', '低'].map((v) => <option key={v}>{v}</option>)}
            </select>,
            <OpsTag>{x.state}</OpsTag>,
            <>
              <button type="button" className="link" onClick={() => update((s) => { s.queue[i].state = s.queue[i].state === '暂停' ? '等待中' : '暂停' })}>{x.state === '暂停' ? '恢复' : '暂停'}</button>
              <button type="button" className="link" onClick={() => update((s) => { s.queue[i].state = '已完成' })}>完成</button>
              <button type="button" className="link" onClick={() => update((s) => { s.queue.splice(i, 1) })}>删除</button>
            </>,
          ])}
        />
      </OpsPanel>
      <OpsPanel title="调度设置">
        <div className="formgrid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 14 }}>
          {['最大并发任务', '显存预算GB', '失败重试次数', '每日预算元'].map((label, i) => (
            <div className="field" key={label}>
              <label>{label}</label>
              <input
                defaultValue={state.config.queue?.[i] || ''}
                onBlur={(e) => update((s) => {
                  const conf = s.config.queue || ['', '', '', '']
                  conf[i] = e.target.value
                  s.config.queue = conf
                })}
              />
            </div>
          ))}
        </div>
        <button type="button" className="btn" onClick={() => notice('配置已保存至本地原型。')}>保存配置</button>
      </OpsPanel>
    </div>
  )
}

export function CalendarPage({ page }: { page: string }) {
  const d = new Date()
  const y = d.getFullYear()
  const m = d.getMonth()
  const n = new Date(y, m + 1, 0).getDate()
  const off = (new Date(y, m, 1).getDay() + 6) % 7
  const [picked, setPicked] = useState<number | null>(null)
  return (
    <div>
      <OpsHead title={titleOf(page)} lede={`${y}年${m + 1}月 · 计划视图`} actions={<Link className="btn alt" to="/queue">任务队列</Link>} />
      <OpsPanel title="月度日历">
        <div className="cal" style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 5 }}>
          {['一', '二', '三', '四', '五', '六', '日'].map((x) => <div className="muted" key={x}>周{x}</div>)}
          {Array.from({ length: off }, (_, i) => <div key={`e${i}`} />)}
          {Array.from({ length: n }, (_, i) => (
            <button
              key={i}
              type="button"
              className="day"
              style={{ border: '1px solid #e2e7ef', background: '#fff', borderRadius: 6, textAlign: 'left', padding: 12, minHeight: 80, color: '#334155' }}
              onClick={() => setPicked(i + 1)}
            >
              <b style={{ display: 'block', marginBottom: 10 }}>{i + 1}</b>
              <small style={{ color: '#8290a4' }}>{page === 'calendar' ? '30套矩阵计划' : '发布计划'}</small>
            </button>
          ))}
        </div>
      </OpsPanel>
      {picked ? (
        <OpsPanel title={`当日计划 ${picked}日`}>
          <OpsNote>每日30套内容计划为示例，不代表已生产。</OpsNote>
          <Link className="btn" to="/matrix">查看矩阵任务</Link>
        </OpsPanel>
      ) : null}
    </div>
  )
}

export function VideoStudioPage() {
  const { update, toast, notice } = useOps()
  const [dur, setDur] = useState(40)
  const [rat, setRat] = useState(20)
  const [name, setName] = useState('企业户外活动宣传片')
  const [style, setStyle] = useState('电影大片风')
  return (
    <div>
      <OpsHead title="AI 视频工作室" lede="本地智能剪辑 · 15—60秒 · AI场景生成 · 专业配音" actions={<button type="button" className="btn" onClick={() => { update((s) => { s.jobs.push(`${name} / ${style} / ${dur}秒`) }); notice('示例视频任务已登记，可在运营总览查看。未执行真实生成。') }}>创建任务</button>} />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsSplit
        equal
        a={(
          <OpsPanel title="任务参数">
            <div className="field"><label>任务名称</label><input value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="field"><label>生产模式</label><select>{['本地素材 + AI补充镜头', '纯AI视频生成', '本地素材智能剪辑'].map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label>风格</label><select value={style} onChange={(e) => setStyle(e.target.value)}>{['电影大片风', '企业宣传风', '纪实纪录片风', '热血运动风', '旅行Vlog风', '自定义参考样片'].map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label>参考素材</label><input type="file" multiple accept="video/*,image/*" /></div>
            <div className="field"><label>成片时长：<b>{dur}秒</b></label><input type="range" min={15} max={60} step={5} value={dur} onChange={(e) => setDur(Number(e.target.value))} /></div>
            <div className="field"><label>AI镜头占比：<b>{rat}%</b></label><input type="range" min={0} max={100} step={5} value={rat} onChange={(e) => setRat(Number(e.target.value))} /></div>
            <div className="grid2">
              <div className="field"><label>画面比例</label><select>{['9:16 竖屏', '16:9 横屏', '1:1 方形', '3:4'].map((x) => <option key={x}>{x}</option>)}</select></div>
              <div className="field"><label>输出分辨率</label><select>{['1080P', '720P', '2K', '4K'].map((x) => <option key={x}>{x}</option>)}</select></div>
            </div>
            <div className="field"><label>配音风格</label><select>{['沉稳磁性男声', '自然亲切女声', '纪录片男声', '品牌授权音色'].map((x) => <option key={x}>{x}</option>)}</select></div>
            {['自动字幕', '智能调色', '防抖降噪', '音画同步', '合规预审'].map((t) => <label className="check" key={t}><input type="checkbox" defaultChecked />{t}</label>)}
          </OpsPanel>
        )}
        b={(
          <OpsPanel title="视频预览与质量检测">
            <div className="video-preview"><div style={{ fontSize: 30 }}>▷<div style={{ fontSize: 12 }}>成片预览占位</div></div></div>
            <div className="timeline"><span>开场</span><span>实拍</span><span>AI场景</span><span>结尾</span></div>
            <OpsBar label="素材匹配示意" value={85} />
            <OpsBar label="配音质量示意" value={92} />
            <OpsBar label="画面一致性示意" value={89} />
            <OpsNote>此为UI原型，创建任务仅保存参数，不会真正生成视频。</OpsNote>
            <Link className="btn alt" to="/video-workbench">本机视频工作台</Link>
          </OpsPanel>
        )}
      />
      <OpsPanel title="生产流水线">
        <div className="grid3">
          {['01 脚本编写', '02 智能分镜', '03 素材检索', '04 AI场景生成', '05 智能剪辑', '06 配音字幕', '07 调色渲染', '08 合规质检', '09 成片输出'].map((x) => <div className="node" key={x}>{x}</div>)}
        </div>
      </OpsPanel>
      <div className="spacer" />
      <OpsPanel title="专业多轨剪辑 · 项目时间轴">
        <div className="toolbar">
          <button type="button" className="btn alt" onClick={() => notice('仅演示文件选择，不上传。')}>导入素材</button>
          <Link className="btn alt" to="/vgen">局部重新生成</Link>
          <button type="button" className="btn alt" onClick={() => notice('配置已保存至本地原型。')}>保存项目参数</button>
        </div>
        <div className="tracks" style={{ background: '#f1f4f9', padding: 12, borderRadius: 8 }}>
          {['视频主轨', 'AI补充镜头', '字幕轨', '配音轨', '背景音乐'].map((x) => (
            <div key={x} style={{ display: 'grid', gridTemplateColumns: '95px 1fr', gap: 8, alignItems: 'center', margin: '7px 0' }}>
              <b>{x}</b>
              <div style={{ display: 'flex', gap: 4 }}>
                {['00:00', '00:10', '00:20', '00:30'].map((v) => (
                  <button key={v} type="button" style={{ border: '1px solid #b8cdf5', background: '#dbe7ff', color: '#315db1', borderRadius: 4, padding: 12, flex: 1 }} onClick={() => notice(`片段 ${v}`)}>{v} 片段</button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="subnote" style={{ fontSize: 12, color: '#8290a4', margin: '10px 0' }}>点击片段可配置镜头参数；原型不执行实际剪辑。</div>
      </OpsPanel>
      <OpsSplit
        equal
        a={(
          <OpsPanel title="专业调色及修复">
            <div className="formgrid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 14 }}>
              {['曝光', '对比度', '饱和度', '色温', 'LUT路径', '补帧帧率'].map((label) => (
                <div className="field" key={label}><label>{label}</label><input placeholder={`请输入${label}`} /></div>
              ))}
            </div>
          </OpsPanel>
        )}
        b={(
          <OpsPanel title="导出设置">
            <div className="field"><label>格式</label><select>{['MP4 H.264', 'MP4 H.265', 'AV1'].map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label>帧率</label><select>{['24fps', '25fps', '30fps', '60fps'].map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label>码率</label><input defaultValue="12 Mbps" /></div>
            <button type="button" className="btn" onClick={() => { update((s) => { s.queue.push({ name: '视频导出任务', priority: '中', state: '等待中', node: '待分配' }) }); notice('已登记模拟任务，可在AI任务调度中心查看。') }}>登记导出任务</button>
          </OpsPanel>
        )}
      />
    </div>
  )
}

export function ArticlePage() {
  const [topic, setTopic] = useState('敦煌企业戈壁徒步团建')
  const [kw, setKw] = useState('戈壁徒步，企业团建，敦煌，沙行记')
  const [out, setOut] = useState('')
  return (
    <div>
      <OpsHead title="AI 图文工作室" lede="标题、文章、封面、配图、SEO/GEO结构优化" actions={<button type="button" className="btn" onClick={() => setOut(`${topic}｜如何做好活动准备？\n\n一、明确活动目标与参与人数\n二、了解路线及服务要求\n三、制定保障与应急方案\n四、确认活动预算及执行流程\n\n关键词：${kw}\n\n以上为模板示例，正式内容应由企业知识库与AI模型生成。`)}>生成示例</button>} />
      <OpsSplit
        equal
        a={(
          <OpsPanel title="生成参数">
            <div className="field"><label>主题</label><input value={topic} onChange={(e) => setTopic(e.target.value)} /></div>
            <div className="field"><label>目标平台</label><select>{[...P, '微信公众号', '知乎', '百家号', '企业官网'].map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label>核心关键词</label><input value={kw} onChange={(e) => setKw(e.target.value)} /></div>
            <div className="field"><label>写作风格</label><select>{['专业知识', '旅行攻略', '企业案例', '行业问答'].map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label>长度</label><select>{['500字', '1000字', '2000字'].map((x) => <option key={x}>{x}</option>)}</select></div>
            {['引用企业知识库', '生成配图方案', 'SEO结构优化', 'GEO问答结构', '平台合规预审'].map((t) => <label className="check" key={t}><input type="checkbox" defaultChecked />{t}</label>)}
          </OpsPanel>
        )}
        b={(
          <OpsPanel title="生成结果预览">
            <textarea rows={19} style={{ width: '100%' }} value={out} onChange={(e) => setOut(e.target.value)} placeholder="点击生成示例查看文案模板" />
            <div className="line"><button type="button" className="btn alt" onClick={() => downloadText('示例图文.txt', out)}>导出示例文案</button></div>
          </OpsPanel>
        )}
      />
    </div>
  )
}

export function PublishCenterPage() {
  const { state, update, toast, notice } = useOps()
  return (
    <div>
      <OpsHead
        title="全媒体发布"
        lede="平台适配 · 发布时间 · 每日额度 · 人工接管"
        actions={<button type="button" className="btn" onClick={() => { update((s) => { s.running = !s.running }); notice(state.running ? '原型调度已暂停' : '原型调度已恢复') }}>{state.running ? '暂停任务' : '恢复任务'}</button>}
      />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsCards items={[
        ['计划接入平台', state.platforms.length, '不代表已获得接口权限'],
        ['已启用', state.platforms.filter((x) => x.on).length, '本地原型配置'],
        ['今日成功', '18', '模拟数据'],
        ['待人工接管', '2', '模拟数据'],
      ]} />
      <OpsPanel title="平台发布计划">
        <OpsTable
          headers={['平台', '每日上限', '发布时间', '今日发布', '启用', '操作']}
          rows={state.platforms.map((p, i) => [
            p.n,
            <input key={`l${i}`} type="number" min={0} max={100} value={p.limit} style={{ width: 72 }} onChange={(e) => update((s) => { s.platforms[i].limit = Math.max(0, Math.min(100, Number(e.target.value))) })} />,
            <input key={`t${i}`} type="time" value={p.time} onChange={(e) => update((s) => { s.platforms[i].time = e.target.value })} />,
            `${p.done}/${p.limit}`,
            <button
              key={`s${i}`}
              type="button"
              className={`switch ${p.on ? 'on' : ''}`}
              aria-label="启用平台"
              style={{ width: 34, height: 19, border: 0, borderRadius: 20, background: p.on ? '#3670e4' : '#c9d2df', position: 'relative' }}
              onClick={() => update((s) => { s.platforms[i].on = !s.platforms[i].on })}
            />,
            <button type="button" className="link" key={`d${i}`} onClick={() => notice(`${p.n}：每日额度 ${p.limit}，时间 ${p.time}，接入状态：未授权（原型）`)}>详情</button>,
          ])}
        />
        <OpsNote>发布额度为用户配置示例。实际接入须验证平台规则、授权、配额；原型不操作真实账号。正式看板见 <Link to="/publish-board">发布任务看板</Link>。</OpsNote>
      </OpsPanel>
    </div>
  )
}

export function MonitorPage({ geo }: { geo: boolean }) {
  const ps = geo ? ['豆包', 'DeepSeek', '千问', 'Kimi', '元宝', '扣子'] : ['百度', '360搜索', '搜狗', '神马', '必应']
  const { toast, notice } = useOps()
  return (
    <div>
      <OpsHead
        title={geo ? 'GEO 监测中心' : 'SEO 监测中心'}
        lede={geo ? '问答采样、品牌提及、推荐顺序、引用来源' : '关键词排名、地区采样、收录与趋势'}
        actions={<button type="button" className="btn" onClick={() => notice('已刷新示例数据，未访问外部平台。')}>模拟监测</button>}
      />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsCards items={geo
        ? [['监测问题', '328', '模拟'], ['品牌提及率', '68.5%', '模拟采样'], ['首位推荐率', '32%', '模拟采样'], ['来源引用率', '45%', '模拟采样']]
        : [['目标关键词', '1,280', '模拟'], ['首页关键词', '126', '模拟'], ['前三关键词', '38', '模拟'], ['已收录文章', '2,360', '模拟']]}
      />
      <OpsPanel title="监测条件">
        <div className="grid3">
          <div className="field"><label>关键词</label><input defaultValue="敦煌戈壁徒步公司" /></div>
          <div className="field"><label>地区</label><select>{['北京', '上海', '兰州', '广州', '全国采样'].map((x) => <option key={x}>{x}</option>)}</select></div>
          <div className="field"><label>方式</label><select>{(geo ? ['联网问答', '普通问答', '多次采样'] : ['移动端', '桌面端', '全部设备']).map((x) => <option key={x}>{x}</option>)}</select></div>
        </div>
      </OpsPanel>
      <OpsSplit
        a={(
          <OpsPanel title={geo ? '平台品牌提及率' : '关键词表现趋势'}>
            {geo ? ps.map((p, i) => <OpsBar key={p} label={p} value={82 - i * 7} />) : <OpsChart />}
          </OpsPanel>
        )}
        b={(
          <OpsPanel title={geo ? '引用来源分析' : '关键词机会'}>
            <OpsTable
              headers={['项目', '指标']}
              rows={(geo ? ['企业官网', '行业媒体', '知乎', '百家号', '旅游平台'] : ['企业团建', '户外赛事', '旅游地接', '活动保障', '旅行攻略']).map((p, i) => [p, geo ? `${42 - i * 7}%` : <OpsTag tone="warn">{i % 2 ? '待覆盖' : '待优化'}</OpsTag>])}
            />
          </OpsPanel>
        )}
      />
      <OpsPanel title="关键词监测记录">
        <OpsTable
          headers={['关键词', ...ps]}
          rows={['敦煌戈壁徒步公司', '敦煌企业团建', '敦煌徒步地接', '户外活动执行公司'].map((k, i) => [
            k,
            ...ps.map((_p, j) => (geo ? ((i + j) % 4 === 0 ? '未提及' : `第${(i + j) % 3 + 1}位`) : `第${(i * 3 + j * 2) % 15 + 1}位`)),
          ])}
        />
        <OpsNote>{geo ? '以上为模拟采样，不能视为全平台搜索量或固定排名。' : '以上为模拟数据，实际排名随地区、设备及时间变化。'} 手记入口：<Link to="/ranks">排名登记中心</Link></OpsNote>
      </OpsPanel>
    </div>
  )
}

export function HardwarePage() {
  const { toast, notice } = useOps()
  return (
    <div>
      <OpsHead title="算力监控中心" lede="本地电脑及未来扩展工作站 · GPU任务调度" actions={<button type="button" className="btn" onClick={() => notice('已刷新示例数据，未访问外部平台。')}>刷新模拟状态</button>} />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsCards items={[['工作站', '1 / 1', '现有电脑'], ['GPU显存', '12GB', 'RTX 4070 Ti'], ['系统内存', '32GB', '当前配置'], ['任务队列', '3', '模拟运行']]} />
      <OpsSplit
        equal
        a={(
          <OpsPanel title="GPU-01 · RTX 4070 Ti">
            <OpsBar label="GPU利用率" value={42} />
            <OpsBar label="显存使用量" value={65} text="7.8 / 12GB" />
            <OpsBar label="温度示意" value={60} text="60°C" />
            <OpsBar label="功耗示意" value={45} text="128W" />
          </OpsPanel>
        )}
        b={(
          <OpsPanel title="设备硬件">
            <OpsTable headers={['硬件', '配置']} rows={[['CPU', 'Intel i7-8700K'], ['内存', '32GB'], ['SSD', '465.8GB'], ['HDD', '1.8TB'], ['GPU', 'RTX 4070 Ti'], ['节点状态', <OpsTag tone="ok">模拟在线</OpsTag>]]} />
          </OpsPanel>
        )}
      />
      <OpsPanel title="任务调度与扩展">
        <OpsTable headers={['节点', '任务', '状态']} rows={[['GPU-01', 'FFmpeg / NVENC 视频渲染', <OpsTag>模拟运行</OpsTag>], ['GPU-01', 'Whisper 语音识别', <OpsTag tone="warn">排队中</OpsTag>], ['计划节点', 'RTX PRO 6000 96GB', <OpsTag tone="warn">待配置</OpsTag>]]} />
      </OpsPanel>
    </div>
  )
}

export function ModelsPage() {
  const { toast, notice } = useOps()
  return (
    <div>
      <OpsHead title="AI 模型管理" lede="本地推理 · 云端API · 模型训练 · 调用策略" actions={<button type="button" className="btn" onClick={() => notice('正式版本需要配置模型服务及授权凭据。')}>添加模型</button>} />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsPanel title="模型注册中心">
        <OpsTable
          headers={['任务', '模型 / 工具', '部署', '状态']}
          rows={[['语言生成', 'Qwen / DeepSeek', '本地或API'], ['视频生成', 'Wan / 可灵', '本地或API'], ['图片生成', 'FLUX / 通义万相', '本地或API'], ['视频渲染', 'FFmpeg', '本地'], ['语音识别', 'Whisper', '本地'], ['专业配音', '授权语音模型', '本地或API'], ['向量检索', 'Embedding', '本地']].map((a) => [...a, <OpsTag tone="warn">待接入</OpsTag>])}
        />
      </OpsPanel>
      <OpsSplit
        equal
        a={(
          <OpsPanel title="模型调用策略">
            <div className="field"><label>运行优先级</label><select>{['本地优先，云端备用', '质量优先', '成本优先'].map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label>每日API预算（元）</label><input defaultValue="100" /></div>
            <div className="field"><label>GPU最大并发</label><select>{['1', '2', '4', '8'].map((x) => <option key={x}>{x}</option>)}</select></div>
            <button type="button" className="btn" onClick={() => notice('已执行原型演示操作，未调用真实服务。')}>保存示例配置</button>
          </OpsPanel>
        )}
        b={(
          <OpsPanel title="本地模型训练">
            <div className="field"><label>训练类型</label><select>{['LoRA微调', 'QLoRA微调', '全参数训练'].map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label>训练数据</label><select>{['员工修改记录', '企业优质文案', '授权视频素材'].map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label>计算节点</label><select>{['GPU-01 RTX 4070 Ti', '规划节点 RTX PRO 6000'].map((x) => <option key={x}>{x}</option>)}</select></div>
            <OpsNote>真实训练需进行显存、模型、数据及计算量评估。</OpsNote>
            <button type="button" className="btn" onClick={() => notice('已执行原型演示操作，未调用真实服务。')}>配置训练任务</button>
          </OpsPanel>
        )}
      />
    </div>
  )
}

export function AssetsPage() {
  const [filter, setFilter] = useState('全部')
  const items: [string, string][] = [['活动航拍', '视频'], ['戈壁徒步实拍', '视频'], ['企业团建纪实', '视频'], ['品牌宣传图', '图片'], ['授权背景音乐', '音频'], ['AI氛围镜头', 'AI素材']]
  const { toast, notice } = useOps()
  return (
    <div>
      <OpsHead title="本地素材库" lede="视频、图片、音频、AI生成素材 · 智能索引与授权" actions={<button type="button" className="btn" onClick={() => notice('仅演示文件选择，不上传或索引实际文件。')}>导入本地素材</button>} />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsCards items={[['视频素材', '1,280', '模拟'], ['图片素材', '3,640', '模拟'], ['音频素材', '86', '模拟'], ['AI生成素材', '120', '模拟']]} />
      <OpsPanel title="素材浏览">
        <div className="tabs">
          {['全部', '视频', '图片', '音频', 'AI素材'].map((x) => (
            <button key={x} type="button" className={filter === x ? 'tab active' : 'tab'} onClick={() => setFilter(x)}>{x}</button>
          ))}
        </div>
        <div className="grid3">
          {items.filter(([, kind]) => filter === '全部' || kind === filter).map(([x]) => (
            <div className="asset" key={x} style={{ border: '1px solid var(--line)', borderRadius: 8, padding: 9 }}>
              <div className="thumb" style={{ height: 115, background: 'linear-gradient(150deg,#7a96ac,#c1cdd0 45%,#c7a582 46%,#917456)', borderRadius: 7, display: 'grid', placeItems: 'center', color: 'white', fontSize: 26 }}>▷</div>
              <b style={{ display: 'block', margin: '9px 0 5px' }}>{x}</b>
              <div className="muted">示例素材 · 预览占位</div>
            </div>
          ))}
        </div>
      </OpsPanel>
    </div>
  )
}

export function FlowPage() {
  return (
    <div>
      <OpsHead title="自动化工作流" lede="定时任务、模型调用、审核与发布的统一调度" actions={<Link className="btn alt" to="/workflow">本机工作流说明</Link>} />
      <OpsPanel title="每日内容生产流程">
        <div className="flow-vert">
          {['定时触发 · 06:00', 'AI选题与关键词分析', '企业知识库检索', '素材匹配及脚本生成', '并行：视频 / 图文 / 配音', '质量检测与合规预审', '员工确认或授权发布', '效果采集与反馈学习'].map((x, i, arr) => (
            <div key={x}>
              <div className="node">{x}</div>
              {i < arr.length - 1 ? <div className="arrow">↓</div> : null}
            </div>
          ))}
        </div>
      </OpsPanel>
    </div>
  )
}

export function StudioPage({ page }: { page: string }) {
  const v = page === 'vgen'
  const im = page === 'image'
  const { update, toast, notice } = useOps()
  return (
    <div>
      <OpsHead title={titleOf(page)} lede="本地模型优先 · 云端可选 · 独立创作任务" actions={<button type="button" className="btn" onClick={() => { update((s) => { s.queue.push({ name: `${titleOf(page)}任务`, priority: '中', state: '等待中', node: '待分配' }) }); notice('已登记模拟任务，可在AI任务调度中心查看。') }}>登记生成任务</button>} />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsSplit
        equal
        a={(
          <OpsPanel title="生成参数">
            <div className="field"><label>任务名称</label><input defaultValue={v ? '戈壁航拍补充镜头' : im ? '品牌宣传配图' : '企业纪录片配音'} /></div>
            <div className="field"><label>模式</label><select>{(v ? ['文生视频', '图生视频', '视频生视频', '首尾帧'] : im ? ['文生图', '图生图', '修复', '封面'] : ['文字转语音', '授权音色克隆', '音频修复']).map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label>模型</label><select>{(v ? ['Wan 本地模型', '其他本地模型', '云端API'] : im ? ['FLUX 本地模型', '其他模型', '云端API'] : ['本地语音模型', '授权云端语音']).map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label>生成指令</label><textarea rows={5} defaultValue="电影纪录片质感，真实自然，品牌风格统一" /></div>
            <div className="field"><label>参考素材</label><input type="file" multiple /></div>
            {v ? (
              <>
                <div className="field"><label>成片时长</label><select>{['15秒', '30秒', '45秒', '60秒'].map((x) => <option key={x}>{x}</option>)}</select></div>
                <div className="field"><label>画质</label><select>{['480P', '720P', '1080P'].map((x) => <option key={x}>{x}</option>)}</select></div>
                <div className="field"><label>分镜长度</label><select>{['5秒', '10秒', '按模型支持'].map((x) => <option key={x}>{x}</option>)}</select></div>
              </>
            ) : im ? (
              <div className="field"><label>尺寸</label><select>{['1080×1920', '1080×1080', '1920×1080'].map((x) => <option key={x}>{x}</option>)}</select></div>
            ) : (
              <>
                <div className="field"><label>音色与情绪</label><select>{['沉稳男声', '自然女声', '纪录片', '激情'].map((x) => <option key={x}>{x}</option>)}</select></div>
                <div className="field"><label>语速</label><select>{['正常', '稍慢', '稍快'].map((x) => <option key={x}>{x}</option>)}</select></div>
              </>
            )}
          </OpsPanel>
        )}
        b={(
          <OpsPanel title="输出预览">
            <div className="editorpreview" style={{ background: '#15243a', borderRadius: 8, minHeight: 220, display: 'grid', placeItems: 'center', color: '#fff' }}>
              {v ? '▷ 视频预览占位' : im ? '▧ 图片预览占位' : '♪ 音频波形占位'}
            </div>
            <OpsNote>未连接真实模型。任务登记后可在任务队列查看。</OpsNote>
            <Link className="btn alt" to="/queue">查看队列</Link>
          </OpsPanel>
        )}
      />
    </div>
  )
}

export function TrainingPage() {
  const { state, update, toast, notice } = useOps()
  return (
    <div>
      <OpsHead title="AI模型训练中心" lede="数据集 · 微调 · 全参数训练 · 评估与回滚" actions={<button type="button" className="btn" onClick={() => { update((s) => { s.queue.push({ name: '企业文案训练', priority: '中', state: '等待中', node: '待分配' }) }); notice('已登记模拟任务，可在AI任务调度中心查看。') }}>登记训练任务</button>} />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsCards items={[['模型', '待接入', '本地'], ['训练任务', state.queue.filter((x) => x.name.includes('训练')).length, '原型登记'], ['当前显卡', '12GB', 'RTX 4070 Ti'], ['训练状态', '未启动', '无真实训练']]} />
      <OpsSplit
        equal
        a={(
          <OpsPanel title="训练任务配置">
            <div className="field"><label>任务名称</label><input defaultValue="企业文案训练" /></div>
            <div className="field"><label>训练方式</label><select>{['LoRA', 'QLoRA', '全参数训练'].map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label>基础模型</label><select>{['7B语言模型', '14B语言模型', '视频模型', '自定义'].map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="field"><label>数据集</label><select>{['员工修改记录', '审核通过文案', '授权视频素材'].map((x) => <option key={x}>{x}</option>)}</select></div>
            <OpsNote>实际训练必须先做显存和计算量检查。</OpsNote>
          </OpsPanel>
        )}
        b={(
          <OpsPanel title="训练监控与评估">
            <OpsChart />
            <OpsBar label="示例训练进度" value={70} text="1400/2000 steps" />
            <Link className="btn alt" to="/datasets">数据集管理</Link>
            {' '}
            <Link className="btn alt" to="/models">模型版本管理</Link>
          </OpsPanel>
        )}
      />
    </div>
  )
}

export function MatrixAccountsPage({ page }: { page: string }) {
  const { state, update } = useOps()
  return (
    <div>
      <OpsHead title={titleOf(page)} lede="10部手机 · 三个平台 · 30个账号" actions={<button type="button" className="btn alt" onClick={() => downloadText('每日30套文案.txt', state.tasks.map(taskText).join('\n\n----------------\n\n'))}>导出文案</button>} />
      <OpsPanel title="账号与任务">
        <OpsTable
          headers={['设备', '平台', '账号定位', '负责人', '状态', '操作']}
          rows={state.tasks.map((t) => [
            String((t.id - 1) % 10 + 1).padStart(2, '0'),
            t.p,
            t.title,
            <input key={t.id} defaultValue={t.staff || '待分配'} onBlur={(e) => update((s) => { const row = s.tasks.find((x) => x.id === t.id); if (row) row.staff = e.target.value })} />,
            <OpsTag>{t.state}</OpsTag>,
            <Link className="link" to={`/edit/${t.id}`}>编辑内容</Link>,
          ])}
        />
      </OpsPanel>
    </div>
  )
}

export function FoldersPage() {
  const { state } = useOps()
  return (
    <div>
      <OpsHead title="手机素材目录" lede="按设备、平台及日期组织内容包" actions={<button type="button" className="btn" onClick={() => downloadText('每日30套文案.txt', state.tasks.map(taskText).join('\n\n----------------\n\n'))}>导出全部示例文案</button>} />
      <OpsPanel title="目录结构">
        {Array.from({ length: 10 }, (_, i) => (
          <details className="panel" key={i} style={{ margin: '6px 0' }}>
            <summary>📁 手机{String(i + 1).padStart(2, '0')}</summary>
            {P.map((p, j) => (
              <div key={p}>
                <div className="line"><b>{p}</b><Link className="link" to={`/edit/${j * 10 + i + 1}`}>导出文案</Link></div>
                <div className="muted">视频成片.mp4（待生成） / 封面.jpg（待生成） / 标题正文.txt</div>
              </div>
            ))}
          </details>
        ))}
      </OpsPanel>
    </div>
  )
}

export function PubQueuePage() {
  const { state } = useOps()
  return (
    <div>
      <OpsHead title="发布任务队列" lede="平台配额 · 授权状态 · 执行记录" actions={<Link className="btn" to="/publish">发布配置</Link>} />
      <OpsPanel title="平台执行记录">
        <OpsTable
          headers={['平台', '计划时间', '已发/上限', '状态', '操作']}
          rows={state.platforms.map((p, i) => [
            p.n,
            p.time,
            `${p.done}/${p.limit}`,
            <OpsTag tone="warn">{!p.on ? '未启用' : p.done >= p.limit ? '额度已满' : '待授权'}</OpsTag>,
            <Link className="link" to="/publish" key={i}>执行详情</Link>,
          ])}
        />
        <OpsNote>原型不会打开或登录真实平台。</OpsNote>
      </OpsPanel>
    </div>
  )
}

export function BackupPage() {
  const { state, reset, toast, notice } = useOps()
  return (
    <div>
      <OpsHead title="备份与恢复" lede="本地原型数据管理" />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsPanel title="数据操作">
        <button type="button" className="btn alt" onClick={() => downloadText('AI运营中台_原型数据.json', JSON.stringify(state, null, 2), 'application/json')}>导出JSON备份</button>
        {' '}
        <button type="button" className="btn alt" onClick={() => { if (confirm('确认重置原型数据？')) reset() }}>重置示例数据</button>
        <div className="field" style={{ marginTop: 16 }}>
          <label>恢复备份</label>
          <input
            type="file"
            accept=".json"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (!file) return
              file.text().then((t) => {
                try {
                  const v = JSON.parse(t)
                  if (!Array.isArray(v.tasks) || v.tasks.length !== 30 || !Array.isArray(v.platforms)) throw new Error('invalid')
                  localStorage.setItem('content-studio-ops-v2', JSON.stringify(v))
                  notice('原型备份已恢复。请刷新页面。')
                  location.reload()
                } catch {
                  notice('备份文件格式不正确。')
                }
              })
            }}
          />
        </div>
        <OpsNote>导入前请核对文件来源。</OpsNote>
      </OpsPanel>
    </div>
  )
}

/** Resolve which special/generic/spec page to show for a nav id. */
export function OpsPageRouter({ page }: { page: string }): ReactElement {
  const special: Record<string, ReactElement> = {
    home: <HomePage />,
    matrix: <MatrixPage />,
    command: <CommandPage />,
    queue: <QueuePage />,
    calendar: <CalendarPage page="calendar" />,
    pubcalendar: <CalendarPage page="pubcalendar" />,
    video: <VideoStudioPage />,
    article: <ArticlePage />,
    publish: <PublishCenterPage />,
    seo: <MonitorPage geo={false} />,
    geo: <MonitorPage geo />,
    hardware: <HardwarePage />,
    models: <ModelsPage />,
    assets: <AssetsPage />,
    flow: <FlowPage />,
    vgen: <StudioPage page="vgen" />,
    image: <StudioPage page="image" />,
    voice: <StudioPage page="voice" />,
    training: <TrainingPage />,
    matrixaccounts: <MatrixAccountsPage page="matrixaccounts" />,
    stafftasks: <MatrixAccountsPage page="stafftasks" />,
    folders: <FoldersPage />,
    pubqueue: <PubQueuePage />,
    backup: <BackupPage />,
  }
  if (special[page]) return special[page]
  if (['decision', 'market', 'knowledge', 'account', 'risk', 'crm', 'learn', 'data', 'settings'].includes(page)) {
    return <GenericPage page={page} />
  }
  return <SpecPage page={page} />
}
