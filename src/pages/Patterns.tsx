import type { LearnedPattern } from '../../shared/types'
import { ErrorNote, Page, beijing, useGet } from '../ui'

interface PatternPage {
  patterns: LearnedPattern[]
  edits: Array<{ id: number; itemId: number; note: string; beforeTitle: string; afterTitle: string; createdAt: string }>
  latestContext: string
  latestDate: string
}

const TAGS: Record<string, string> = {
  shorter_title: '标题更短',
  longer_title: '标题加长',
  shorter_body: '正文缩短',
  longer_body: '正文加长',
  keyword_front: '关键词前置',
  keyword_edit: '关键词调整',
  softer_claim: '说法改温和',
  calmer_tone: '语气更克制',
  wording: '措辞',
}

export function PatternsPage() {
  const { data, error, loading } = useGet<PatternPage>('/api/patterns')
  return (
    <Page title="AI反馈学习" lede="员工改稿偏好、标签与改前改后">
      {loading ? <p className="muted">读取中…</p> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {data ? (
        <div className="split">
          <div className="stack">
            {data.patterns.length === 0 ? <p className="empty">暂无</p> : null}
            {data.patterns.map((pattern) => (
              <article key={pattern.id} className="panel">
                <p className="kicker">{beijing(pattern.createdAt)}{pattern.itemId ? ` · 稿件 ${pattern.itemId}` : ' · 早于本批'}</p>
                <h2>{pattern.note}</h2>
                <p className="keywords">{pattern.tags.map((tag) => TAGS[tag] ?? tag).join(' · ')}</p>
              </article>
            ))}
            <section className="panel">
              <h2>改前改后</h2>
              {data.edits.length === 0 ? <p className="empty">暂无</p> : (
                <ul className="changes">
                  {data.edits.map((edit) => (
                    <li key={edit.id}>
                      <strong>{edit.note}</strong>
                      <span>稿件 {edit.itemId} · {beijing(edit.createdAt)}</span>
                      <p>改前标题：{edit.beforeTitle}</p>
                      <p>改后标题：{edit.afterTitle}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
          <section className="panel">
            <h2>生成上下文</h2>
            <p className="muted">{data.latestDate || '暂无'}</p>
            <pre>{data.latestContext || '（空）'}</pre>
          </section>
        </div>
      ) : null}
    </Page>
  )
}
