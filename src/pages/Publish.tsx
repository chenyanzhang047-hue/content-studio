import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ITEM_STATUS } from '../../shared/catalog'
import type { PlatformInfo, PublishBoard } from '../../shared/types'
import { api } from '../api'
import { DateBar, ErrorNote, Notice, Page, StatusPill, useDate, useGet } from '../ui'

export function PublishPage() {
  const { date } = useDate()
  const { data, error, loading, setData, reload } = useGet<PublishBoard>(`/api/publish?date=${date}`)
  const catalog = useGet<PlatformInfo[]>(`/api/platforms?date=${date}`)
  const [message, setMessage] = useState('')

  async function mark(id: number) {
    const board = await api<PublishBoard>(`/api/publish/${id}/mark`, { method: 'POST' })
    setData(board)
    setMessage('已记账')
  }

  async function violation(id: number, flag: boolean, note: string) {
    await api(`/api/publish/${id}/violation`, { method: 'POST', body: JSON.stringify({ flag, note }) })
    setMessage(flag ? '已标违规' : '已取消违规')
    reload()
  }

  return (
    <Page title="发布任务看板" lede="平台配额 · 计划时间 · 本地记账" actions={<DateBar />}>
      {message ? <Notice>{message}</Notice> : null}
      {loading ? <p className="muted">读取中…</p> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {(data?.groups ?? []).map((group) => (
        <section key={group.code} className="panel block">
          <div className="row-between">
            <h2>{group.name}</h2>
            <span className={group.remaining === 0 ? 'pill cap' : 'pill ok'}>
              {group.published}/{group.dailyCap}{group.remaining === 0 ? ' 已满' : ` 剩 ${group.remaining}`}
            </span>
          </div>
          {group.rows.length === 0 ? <p className="empty">暂无</p> : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>账号</th>
                    <th>计划时间</th>
                    <th>稿件</th>
                    <th>状态</th>
                    <th>违规</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {group.rows.map((row) => (
                    <tr key={row.id}>
                      <td>{row.accountName}</td>
                      <td>{row.plannedTime}</td>
                      <td>{row.itemId ? <Link to={`/items/${row.itemId}`}>{row.title}</Link> : row.title}<span className="mini">{ITEM_STATUS[row.itemStatus] ?? row.itemStatus}</span></td>
                      <td><StatusPill status={row.status} />{row.blockReason && row.status !== '已达上限' ? <span className="mini">{row.blockReason}</span> : null}</td>
                      <td>
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={row.violationFlag}
                            onChange={(event) => violation(row.id, event.target.checked, row.violationNote).catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '标记失败'))}
                          />
                          违规
                        </label>
                        <input
                          className="note"
                          defaultValue={row.violationNote}
                          placeholder="备注"
                          onBlur={(event) => {
                            if (event.target.value !== row.violationNote) {
                              violation(row.id, row.violationFlag, event.target.value).catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '备注失败'))
                            }
                          }}
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn"
                          disabled={!row.canPublish}
                          title={row.blockReason || '本地记账'}
                          onClick={() => mark(row.id).catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '记账失败'))}
                        >
                          记已发
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}
      <section className="panel block">
        <div className="row-between">
          <h2>其余平台</h2>
          <Link to="/browser">浏览器发布</Link>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>平台</th><th>今日</th><th>状态</th></tr></thead>
            <tbody>
              {(catalog.data ?? []).filter((item) => item.tier !== 'matrix').map((item) => (
                <tr key={item.code}>
                  <td>{item.name}</td>
                  <td>{item.publishedToday}/{item.dailyCap}{item.remaining === 0 ? ' 已满' : ''}</td>
                  <td><span className="tag off">未接</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </Page>
  )
}
