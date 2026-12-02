import { useState } from 'react'
import { PLATFORM_LIST } from '../../shared/catalog'
import type { PlatformInfo } from '../../shared/types'
import { api } from '../api'
import { ContractNote } from '../contract'
import { ErrorNote, Notice, Page, useDate, useGet } from '../ui'

const STEPS = ['打开浏览器', '登录账号', '填写标题', '填写二级标题', '填写正文', '配上图片或视频', '发布']

export function BrowserPage() {
  const { date } = useDate()
  const { data, error, loading } = useGet<PlatformInfo[]>(`/api/platforms?date=${date}`)
  const [code, setCode] = useState('wechat')
  const [message, setMessage] = useState('')
  const byCode = new Map((data ?? []).map((item) => [item.code, item]))
  const current = byCode.get(code)

  async function run() {
    const result = await api<{ state: string; detail: string }>('/api/reserved/browser', {
      method: 'POST',
      body: JSON.stringify({ platform: code }),
    })
    setMessage(`${result.state}。${result.detail}`)
  }

  return (
    <Page title="浏览器发布" lede="目录平台发布步骤示意 · 接口未接">
      <ContractNote id="browser" />
      {loading ? <p className="muted">读取中…</p> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <div className="split">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>平台</th><th>今日上限</th><th>发布</th></tr>
            </thead>
            <tbody>
              {PLATFORM_LIST.map((item) => {
                const info = byCode.get(item.code)
                const matrix = item.tier === 'matrix'
                return (
                  <tr key={item.code}>
                    <td>
                      <button type="button" className="btn alt" onClick={() => { setCode(item.code); setMessage('') }}>{item.name}</button>
                    </td>
                    <td>{info ? `${info.publishedToday}/${info.dailyCap}` : '—'}</td>
                    <td>{matrix ? '员工下载' : <span className="tag off">未接</span>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <section className="panel">
          <div className="row-between">
            <h2>{current?.name ?? code}</h2>
            <span className="tag off">未接</span>
          </div>
          <ol className="flow">
            {STEPS.map((step, index) => (
              <li key={step}><strong>{index + 1}</strong>{step}</li>
            ))}
          </ol>
          <p className="muted">{current?.tier === 'matrix' ? '矩阵：员工下载后自发' : '仅流程试跑'}</p>
          <button type="button" className="btn primary" onClick={() => run().catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '调用失败'))}>
            试一次
          </button>
          {message ? <Notice>{message}</Notice> : null}
        </section>
      </div>
    </Page>
  )
}
