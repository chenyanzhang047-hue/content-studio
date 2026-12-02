import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { phoneLabel } from '../../shared/catalog'
import type { ContentItem, LearnedPattern } from '../../shared/types'
import { api } from '../api'
import { isDemoMode } from '../demo/client'
import { ErrorNote, Notice, Page, Prose, StatusPill, beijing, useGet } from '../ui'

function splitKeywords(value: string): string[] {
  return value.split(/[、,，]/).map((item) => item.trim()).filter(Boolean)
}

function coverDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function downloadBlob(filename: string, content: string, type: string): void {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content], { type }))
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

function markdownFromItem(item: ContentItem): string {
  return [
    `# ${item.title}`,
    '',
    item.secondaryTitle,
    '',
    `平台：${item.platformName}`,
    `关键词：${item.keywords.join('、')}`,
    '',
    item.body,
    '',
    `配图：${item.imageBrief}`,
  ].join('\n')
}

export function EditorPage() {
  const params = useParams()
  const id = params.id ?? ''
  const { data, error, loading, reload } = useGet<ContentItem>(id ? `/api/items/${id}` : null)
  const [title, setTitle] = useState('')
  const [secondaryTitle, setSecondaryTitle] = useState('')
  const [body, setBody] = useState('')
  const [keywords, setKeywords] = useState('')
  const [message, setMessage] = useState('')
  const [pattern, setPattern] = useState<LearnedPattern | null>(null)

  useEffect(() => {
    if (!data) return
    setTitle(data.title)
    setSecondaryTitle(data.secondaryTitle)
    setBody(data.body)
    setKeywords(data.keywords.join('、'))
  }, [data])

  async function save() {
    const result = await api<{ item: ContentItem; pattern: LearnedPattern }>(`/api/items/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ title, secondaryTitle, body, keywords: splitKeywords(keywords) }),
    })
    setPattern(result.pattern)
    setMessage(`已保存，并记下一条学习记录：${result.pattern.note}`)
    reload()
  }

  async function check() {
    const next = await api<ContentItem>(`/api/items/${id}/check`, { method: 'POST' })
    const changes = next.ruleLog.changes.length
    setMessage(next.ruleLog.passed ? (changes ? `预检改写了 ${changes} 处，现在可以发布。` : '预检通过，没有要改的句子。') : '仍有风险，还不能标为可发布。')
    setPattern(null)
    reload()
  }

  return (
    <Page
      title="编辑稿件"
      lede="保存时会留下改前改后，并写一条学习记录。预检会改标题、正文和配图说明。下载包只在本地，矩阵账号不从这里自动发。"
      actions={<Link className="btn ghost" to="/batch">返回今日内容</Link>}
    >
      {loading ? <p className="muted">正在读取…</p> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {data ? (
        <div className="editor-layout">
          <form
            className="card"
            onSubmit={(event) => {
              event.preventDefault()
              save().catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '保存失败'))
            }}
          >
            <div className="row-between">
              <span className="kicker">{phoneLabel(data.accountSlot)} · {data.platformName}账号 {data.accountSlot}</span>
              <StatusPill status={data.status} />
            </div>
            <label>标题<input value={title} onChange={(event) => setTitle(event.target.value)} /></label>
            <label>副标题<input value={secondaryTitle} onChange={(event) => setSecondaryTitle(event.target.value)} /></label>
            <label>关键词<input value={keywords} onChange={(event) => setKeywords(event.target.value)} /></label>
            <p className="muted">用顿号分开。第一个词应出现在标题里。</p>
            <label>正文<textarea rows={18} value={body} onChange={(event) => setBody(event.target.value)} /></label>
            <div className="button-row">
              <button className="btn primary" type="submit">保存修改</button>
              <button
                className="btn"
                type="button"
                disabled={data.status === 'published'}
                onClick={() => check().catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '预检失败'))}
              >
                预检并标为可发布
              </button>
            </div>
            {message ? <Notice>{message}</Notice> : null}
            {pattern ? <p className="muted">标签：{pattern.tags.join('、') || '无'}</p> : null}
            <div className="button-row">
              {isDemoMode() ? (
                <>
                  <button className="btn" type="button" onClick={() => downloadBlob('文案.md', markdownFromItem(data), 'text/markdown;charset=utf-8')}>下载 Markdown</button>
                  <button className="btn" type="button" onClick={() => downloadBlob('封面.svg', data.coverSvg, 'image/svg+xml')}>下载封面 SVG</button>
                  <button className="btn" type="button" onClick={() => setMessage('公开演示不提供压缩包，请本机 npm run dev 后下载。')}>下载压缩包</button>
                </>
              ) : (
                <>
                  <a className="btn" href={`/api/items/${data.id}/pack.md`}>下载 Markdown</a>
                  <a className="btn" href={`/api/items/${data.id}/cover.svg`}>下载封面 SVG</a>
                  <a className="btn" href={`/api/items/${data.id}/pack.zip`}>下载压缩包</a>
                </>
              )}
            </div>
          </form>
          <div className="stack">
            <section className="card">
              <h2>封面占位</h2>
              <img className="cover" alt="封面占位" src={coverDataUri(data.coverSvg)} />
              <p>{data.imageBrief}</p>
              <p className="muted">预检会改这段配图说明里的风险句。</p>
            </section>
            <section className="card">
              <h2>视频分镜 · {data.videoPlan.durationSec} 秒</h2>
              <p className="kicker">来源：本地素材 · {data.videoPlan.ffmpeg.reason}</p>
              <dl className="facts">
                <div><dt>尺寸</dt><dd>{data.videoPlan.style.size}</dd></div>
                <div><dt>滤镜</dt><dd>{data.videoPlan.style.filter}</dd></div>
                <div><dt>色彩</dt><dd>{data.videoPlan.style.color}</dd></div>
                <div><dt>备注</dt><dd>{data.videoPlan.style.note}</dd></div>
                <div><dt>转场</dt><dd>{data.videoPlan.bridges.join(' / ')}</dd></div>
              </dl>
              <h3>口播</h3>
              <p>{data.videoPlan.voiceover}</p>
              <h3>镜头</h3>
              <ul className="shots">
                {data.videoPlan.shots.map((shot) => (
                  <li key={shot.at}><strong>{shot.at}</strong> {shot.visual}<span>{shot.material}</span></li>
                ))}
              </ul>
            </section>
            <section className="card">
              <h2>预检记录</h2>
              <p className="muted">{beijing(data.ruleLog.checkedAt)} · {data.ruleLog.passed ? '通过' : '未通过'}</p>
              {data.ruleLog.changes.length === 0 ? <p>没有改写。</p> : (
                <ul className="changes">
                  {data.ruleLog.changes.map((change, index) => (
                    <li key={`${change.code}-${index}`}>
                      <strong>{change.rule} · {change.field === 'imageBrief' ? '配图说明' : change.field === 'secondaryTitle' ? '副标题' : change.field === 'body' ? '正文' : '标题'}</strong>
                      <span>{change.detail}</span>
                      <details>
                        <summary>查看改前改后</summary>
                        <p>改前：{change.before}</p>
                        <p>改后：{change.after}</p>
                      </details>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="card">
              <h2>引用的事实</h2>
              <ul>{data.usedFacts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
              {data.appliedPatterns.length ? (
                <>
                  <h3>生成时读过的学习记录</h3>
                  <ul>{data.appliedPatterns.map((note) => <li key={note}>{note}</li>)}</ul>
                </>
              ) : null}
              <details>
                <summary>本次生成上下文</summary>
                <pre>{data.promptContext}</pre>
              </details>
            </section>
            <section className="card">
              <h2>正文预览</h2>
              <Prose text={body} />
            </section>
          </div>
        </div>
      ) : null}
    </Page>
  )
}
