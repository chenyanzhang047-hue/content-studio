import { useState } from 'react'
import { SOURCES } from '../../shared/catalog'
import type { RankBoard, RankRecord } from '../../shared/types'
import { api } from '../api'
import { ContractNote } from '../contract'
import { ErrorNote, Page, beijing, useGet } from '../ui'

function cellText(record: RankRecord | null): string {
  if (!record) return '—'
  if (record.outcome === 'rank') return `第 ${record.rankValue}`
  if (record.outcome === 'mention') return '提及'
  return '未见'
}

export function RanksPage() {
  const { data, error, loading, reload } = useGet<RankBoard>('/api/ranks')
  const [keyword, setKeyword] = useState('颈肩推拿')
  const [source, setSource] = useState('百度')
  const [outcome, setOutcome] = useState('rank')
  const [rankValue, setRankValue] = useState('8')
  const [region, setRegion] = useState('杭州办公室')
  const [note, setNote] = useState('')
  const [volume, setVolume] = useState('')
  const [answerRank, setAnswerRank] = useState('')
  const [message, setMessage] = useState('')
  const sourceKind = SOURCES.find((item) => item.name === source)?.kind

  async function submit() {
    await api('/api/ranks', {
      method: 'POST',
      body: JSON.stringify({
        keyword,
        source,
        outcome,
        rankValue: outcome === 'rank' ? Number(rankValue) : null,
        searchVolume: volume === '' ? null : Number(volume),
        answerRank: sourceKind === 'ai' && answerRank !== '' ? Number(answerRank) : null,
        region,
        note,
      }),
    })
    setNote('')
    setMessage('已记下。表格用同一关键词和来源的最新一条。')
    reload()
  }

  async function remove(id: number) {
    await api(`/api/ranks/${id}`, { method: 'DELETE' })
    reload()
  }

  return (
    <Page title="排名登记" lede="按关键词、地区看搜索和问答。搜索：百度、360、神马、搜狗。问答：豆包、扣子、DeepSeek、千问、Kimi、元宝，记搜索量和回答名次。现在只记手写，实时拉取还没接。">
      <ContractNote id="ranks" />
      {loading ? <p className="muted">正在读取…</p> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {data ? (
        <>
          <div className="table-wrap">
            <table className="matrix">
              <thead>
                <tr>
                  <th>关键词</th>
                  {data.sources.map((item) => <th key={item.name}>{item.name}<span>{item.kind === 'search' ? '搜索' : '问答'}</span></th>)}
                </tr>
              </thead>
              <tbody>
                {data.keywords.map((word) => (
                  <tr key={word}>
                    <th>{word}</th>
                    {data.sources.map((item) => {
                      const record = data.cells[`${word}||${item.name}`]
                      return (
                        <td key={item.name} className={record?.outcome ?? 'empty'} title={record ? `${beijing(record.recordedAt)} ${record.region} ${record.note}` : '还没有记录'}>
                          {cellText(record)}
                          {record?.searchVolume != null ? <span>搜索量 {record.searchVolume}</span> : null}
                          {record?.answerRank != null ? <span>回答第 {record.answerRank}</span> : null}
                          {record?.region ? <span>{record.region}</span> : null}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <form
            className="card rank-form"
            onSubmit={(event) => {
              event.preventDefault()
              submit().catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '保存失败'))
            }}
          >
            <h2>记一条</h2>
            <div className="form-grid">
              <label>关键词<input list="keyword-list" value={keyword} onChange={(event) => setKeyword(event.target.value)} /></label>
              <datalist id="keyword-list">
                {data.keywords.map((word) => <option key={word} value={word} />)}
              </datalist>
              <label>
                来源
                <select value={source} onChange={(event) => setSource(event.target.value)}>
                  <optgroup label="搜索">
                    {SOURCES.filter((item) => item.kind === 'search').map((item) => <option key={item.name}>{item.name}</option>)}
                  </optgroup>
                  <optgroup label="问答">
                    {SOURCES.filter((item) => item.kind === 'ai').map((item) => <option key={item.name}>{item.name}</option>)}
                  </optgroup>
                </select>
              </label>
              <label>
                结果
                <select value={outcome} onChange={(event) => setOutcome(event.target.value)}>
                  <option value="rank">排名</option>
                  <option value="mention">提及</option>
                  <option value="unseen">未见</option>
                </select>
              </label>
              {outcome === 'rank' ? (
                <label>名次<input type="number" min={1} max={100} value={rankValue} onChange={(event) => setRankValue(event.target.value)} /></label>
              ) : null}
              <label>搜索量<input value={volume} onChange={(event) => setVolume(event.target.value)} placeholder="可留空" /></label>
              {sourceKind === 'ai' ? (
                <label>回答名次<input value={answerRank} onChange={(event) => setAnswerRank(event.target.value)} placeholder="可留空" /></label>
              ) : null}
              <label>地区或 IP 备注<input value={region} onChange={(event) => setRegion(event.target.value)} placeholder="例如杭州办公室" /></label>
              <label>补充<input value={note} onChange={(event) => setNote(event.target.value)} /></label>
            </div>
            <div className="button-row">
              <button className="btn primary" type="submit">写入记录</button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  api<{ state: string; detail: string }>('/api/reserved/ranks', {
                    method: 'POST',
                    body: JSON.stringify({ keyword, source, region }),
                  })
                    .then((result) => setMessage(`${result.state}。${result.detail}`))
                    .catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '调用失败'))
                }}
              >
                拉取实时排名
              </button>
              <span className="pill off">接口未接</span>
            </div>
            {message ? <p className="muted">{message}</p> : null}
          </form>
          <section className="card block">
            <h2>全部手记</h2>
            <ul className="changes">
              {data.records.map((record) => (
                <li key={record.id}>
                  <strong>{record.keyword} · {record.source}</strong>
                  <span>{cellText(record)} · {record.region || '未标地区'} · {beijing(record.recordedAt)}</span>
                  {record.note ? <p>{record.note}</p> : null}
                  <button type="button" className="btn ghost" onClick={() => remove(record.id).catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '删除失败'))}>删除</button>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}
    </Page>
  )
}
