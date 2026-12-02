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
    setMessage('已在本地记为已发布。没有登录，也没有发到平台。')
  }

  async function violation(id: number, flag: boolean, note: string) {
    await api(`/api/publish/${id}/violation`, { method: 'POST', body: JSON.stringify({ flag, note }) })
    setMessage(flag ? '已标上违规，状态仍按配额计算。' : '已取消违规标记。')
    reload()
  }

  return (
    <Page
      title="发布看板"
      lede="每行是一部手机上的矩阵账号。这里只记账：计划时间、稿件、有没有人工标违规。不会打开浏览器去发。"
      actions={<DateBar />}
    >
      <Notice>{message || '其余平台的自动发布在「浏览器发布」，接口还没接。到了上限就不能再记。'}</Notice>
      {loading ? <p className="muted">正在读取…</p> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {(data?.groups ?? []).map((group) => (
        <section key={group.code} className="card block">
          <div className="row-between">
            <h2>{group.name}</h2>
            <span className={group.remaining === 0 ? 'pill cap' : 'pill ok'}>
              {group.published}/{group.dailyCap}{group.remaining === 0 ? ' 已达上限' : ` 还可记账 ${group.remaining}`}
            </span>
          </div>
          {group.rows.length === 0 ? <p className="empty">这一天还没有账号行。</p> : (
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
                          人工标记
                        </label>
                        <input
                          className="note"
                          defaultValue={row.violationNote}
                          placeholder="备注，例如封面字太多"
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
                          title={row.blockReason || '只在本地记账'}
                          onClick={() => mark(row.id).catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '记账失败'))}
                        >
                          记为已发布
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
      <section className="card block">
        <div className="row-between">
          <h2>其余平台</h2>
          <Link to="/browser">浏览器发布</Link>
        </div>
        <p className="muted">这些平台有配额和时间，没有矩阵账号。自动打开发布的接口还没接。</p>
        <div className="table-wrap">
          <table>
            <thead><tr><th>平台</th><th>今日</th><th>状态</th></tr></thead>
            <tbody>
              {(catalog.data ?? []).filter((item) => item.tier !== 'matrix').map((item) => (
                <tr key={item.code}>
                  <td>{item.name}</td>
                  <td>{item.publishedToday}/{item.dailyCap}{item.remaining === 0 ? ' 已达上限' : ''}</td>
                  <td><span className="pill off">接口未接</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </Page>
  )
}
