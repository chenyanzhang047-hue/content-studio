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
    setMessage(`已保存 · ${result.pattern.note}`)
    reload()
  }

  async function check() {
    const next = await api<ContentItem>(`/api/items/${id}/check`, { method: 'POST' })
    const changes = next.ruleLog.changes.length
    setMessage(next.ruleLog.passed ? (changes ? `预检改写 ${changes} 处` : '预检通过') : '仍有风险')
    setPattern(null)
    reload()
  }

  return (
    <Page title="内容审核与编辑" lede="标题、正文、封面与预检" actions={<Link className="btn alt" to="/batch">返回列表</Link>}>
      {loading ? <p className="muted">读取中…</p> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {data ? (
        <div className="editor-layout">
          <form
            className="panel"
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
            <label>关键词<input value={keywords} onChange={(event) => setKeywords(event.target.value)} placeholder="顿号分隔" /></label>
            <label>正文<textarea rows={16} value={body} onChange={(event) => setBody(event.target.value)} /></label>
            <div className="button-row">
              <button className="btn primary" type="submit">保存</button>
              <button
                className="btn"
                type="button"
                disabled={data.status === 'published'}
                onClick={() => check().catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '预检失败'))}
              >
                预检
              </button>
            </div>
            {message ? <Notice>{message}</Notice> : null}
            {pattern ? <p className="muted">{pattern.tags.join('、') || '无标签'}</p> : null}
            <div className="button-row">
              {isDemoMode() ? (
                <>
                  <button className="btn" type="button" onClick={() => downloadBlob('文案.md', markdownFromItem(data), 'text/markdown;charset=utf-8')}>Markdown</button>
                  <button className="btn" type="button" onClick={() => downloadBlob('封面.svg', data.coverSvg, 'image/svg+xml')}>封面</button>
                  <button className="btn" type="button" onClick={() => setMessage('演示不可下压缩包，请本机运行')}>压缩包</button>
                </>
              ) : (
                <>
                  <a className="btn" href={`/api/items/${data.id}/pack.md`}>Markdown</a>
                  <a className="btn" href={`/api/items/${data.id}/cover.svg`}>封面</a>
                  <a className="btn" href={`/api/items/${data.id}/pack.zip`}>压缩包</a>
                </>
              )}
            </div>
          </form>
          <div className="stack">
            <section className="panel">
              <h2>封面</h2>
              <img className="cover" alt="封面" src={coverDataUri(data.coverSvg)} />
              <p>{data.imageBrief}</p>
            </section>
            <section className="panel">
              <h2>分镜 · {data.videoPlan.durationSec}s</h2>
              <p className="kicker">{data.videoPlan.ffmpeg.reason}</p>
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
            <section className="panel">
              <h2>预检</h2>
              <p className="muted">{beijing(data.ruleLog.checkedAt)} · {data.ruleLog.passed ? '通过' : '未通过'}</p>
              {data.ruleLog.changes.length === 0 ? <p className="empty">无改写</p> : (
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
            <section className="panel">
              <h2>引用事实</h2>
              <ul>{data.usedFacts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
              {data.appliedPatterns.length ? (
                <>
                  <h3>学习记录</h3>
                  <ul>{data.appliedPatterns.map((note) => <li key={note}>{note}</li>)}</ul>
                </>
              ) : null}
              <details>
                <summary>生成上下文</summary>
                <pre>{data.promptContext}</pre>
              </details>
            </section>
            <section className="panel">
              <h2>预览</h2>
              <Prose text={body} />
            </section>
          </div>
        </div>
      ) : null}
    </Page>
  )
}
