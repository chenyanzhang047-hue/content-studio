import { Link } from 'react-router-dom'
import { OPS_GENERIC } from '../../ops/generic'
import { useOps } from '../../ops/useOps'
import { OpsChart, OpsHead, OpsNote, OpsPanel, OpsTable, OpsTag, OpsToast } from '../../ops/widgets'

const ICONS = ['▤', '◇', '▧', '◎', '✧', '▦']

export function GenericPage({ page }: { page: string }) {
  const def = OPS_GENERIC[page]
  const { state, toast, notice } = useOps()
  if (!def) return <OpsNote>未找到该功能页。</OpsNote>
  const [title, lede, hubs, rows] = def

  return (
    <div>
      <OpsHead
        title={title}
        lede={lede}
        actions={(
          <button
            type="button"
            className="btn"
            onClick={() => notice(page === 'knowledge' ? '请到企业知识库维护正式条目，或在本机导入。' : '已登记示例配置（原型）。')}
          >
            {page === 'knowledge' ? '导入知识文件' : '新增配置'}
          </button>
        )}
      />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <div className="grid3">
        {hubs.map((x, i) => (
          <div className="panel" key={x} style={{ margin: 0 }}>
            <div style={{ color: '#4677e9', fontSize: 24, marginBottom: 14 }}>{ICONS[i % ICONS.length]}</div>
            <h3>{x}</h3>
            <div className="muted">功能规划入口</div>
          </div>
        ))}
      </div>
      <div className="spacer" />
      <OpsPanel title="数据及任务记录">
        <OpsTable
          headers={['项目', '详情', '状态', '操作']}
          rows={rows.map((r) => [r[0], r[1], <OpsTag tone="warn">{r[2]}</OpsTag>, <button type="button" className="link" onClick={() => notice('此处为功能详情入口，实际业务数据和处理逻辑尚未接入。')}>查看</button>])}
        />
      </OpsPanel>
      {page === 'learn' ? (
        <>
          <div className="spacer" />
          <OpsPanel title="员工修改历史">
            {state.feedback.length === 0 ? (
              <div className="empty">暂无人工修改记录。可在矩阵内容中心编辑并确认一条内容。</div>
            ) : (
              <OpsTable
                headers={['平台', '修改前', '修改后', '原因']}
                rows={state.feedback.map((r) => [r.p, r.before, r.after, r.reason])}
              />
            )}
            <div className="note" style={{ marginTop: 12 }}>
              正式学习记录也可查看 <Link to="/patterns">AI反馈学习（本机 API）</Link>。
            </div>
          </OpsPanel>
        </>
      ) : null}
      {page === 'data' ? (
        <>
          <div className="spacer" />
          <OpsPanel title="运营趋势示意"><OpsChart /></OpsPanel>
        </>
      ) : null}
      {page === 'settings' ? (
        <>
          <div className="spacer" />
          <OpsPanel title="本地运行配置">
            <div className="field"><label>素材目录</label><input defaultValue="D:\\AI-Media" /></div>
            <div className="field"><label>成片输出目录</label><input defaultValue="D:\\AI-Output" /></div>
            {['开机启动', '关闭窗口后后台运行', '自动释放显存', '任务失败提醒'].map((t) => (
              <label className="check" key={t}><input type="checkbox" defaultChecked />{t}</label>
            ))}
            <div className="toolbar">
              <button type="button" className="btn alt" onClick={() => notice('请使用系统管理 · 备份与恢复导出 JSON。')}>导出原型数据</button>
            </div>
          </OpsPanel>
        </>
      ) : null}
      {page === 'knowledge' ? (
        <OpsNote>正式可写知识条目请使用 <Link to="/knowledge">企业知识库（本机 API）</Link>；本页为运营中台规划入口。</OpsNote>
      ) : null}
    </div>
  )
}
