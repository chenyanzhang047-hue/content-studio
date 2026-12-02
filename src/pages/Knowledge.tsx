import { useState } from 'react'
import { KIND_LABEL, SCOPE_LABEL } from '../../shared/catalog'
import type { KnowledgeEntry } from '../../shared/types'
import { api } from '../api'
import { ErrorNote, Notice, Page, useGet } from '../ui'

const KINDS = Object.keys(KIND_LABEL)
const SCOPES = Object.keys(SCOPE_LABEL)

const EMPTY = { id: 0, kind: 'product_fact', title: '', body: '', scope: 'dune' }

export function KnowledgePage() {
  const { data, error, loading, reload } = useGet<KnowledgeEntry[]>('/api/knowledge')
  const [form, setForm] = useState(EMPTY)
  const [message, setMessage] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const entries = data ?? []

  function edit(entry: KnowledgeEntry) {
    setForm({ id: entry.id, kind: entry.kind, title: entry.title, body: entry.body, scope: entry.scope || 'dune' })
    setMessage('')
    setConfirmDelete(false)
  }

  async function save() {
    setMessage('')
    const payload = { kind: form.kind, title: form.title, body: form.body, scope: form.scope }
    if (form.id) await api(`/api/knowledge/${form.id}`, { method: 'PUT', body: JSON.stringify(payload) })
    else await api('/api/knowledge', { method: 'POST', body: JSON.stringify(payload) })
    setMessage(form.id ? '已保存' : '已新增')
    setForm(EMPTY)
    reload()
  }

  async function remove() {
    if (!form.id) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    await api(`/api/knowledge/${form.id}`, { method: 'DELETE' })
    setForm(EMPTY)
    setConfirmDelete(false)
    setMessage('已删除。')
    reload()
  }

  return (
    <Page title="企业知识库" lede="企业事实、品牌规范与可检索条目">
      {loading ? <p className="muted">读取中…</p> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <div className="split">
        <div className="stack">
          {KINDS.map((kind) => (
            <section key={kind} className="panel">
              <h2>{KIND_LABEL[kind]}</h2>
              <ul className="entry-list">
                {entries.filter((entry) => entry.kind === kind).map((entry) => (
                  <li key={entry.id}>
                    <button type="button" className={form.id === entry.id ? 'entry active' : 'entry'} onClick={() => edit(entry)}>
                      <strong>{entry.title}</strong>
                      <span>{entry.body}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <form
          className="panel editor-card"
          onSubmit={(event) => {
            event.preventDefault()
            save().catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '保存失败'))
          }}
        >
          <div className="row-between">
            <h2>{form.id ? '编辑条目' : '新建条目'}</h2>
            <button type="button" className="btn alt" onClick={() => { setForm(EMPTY); setConfirmDelete(false) }}>新建</button>
          </div>
          <label>
            类型
            <select value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value })}>
              {KINDS.map((kind) => <option key={kind} value={kind}>{KIND_LABEL[kind]}</option>)}
            </select>
          </label>
          {form.kind === 'product_fact' ? (
            <label>
              适用范围
              <select value={form.scope} onChange={(event) => setForm({ ...form, scope: event.target.value })}>
                {SCOPES.map((scope) => <option key={scope} value={scope}>{SCOPE_LABEL[scope]}</option>)}
              </select>
            </label>
          ) : null}
          <label>
            标题
            <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          </label>
          <label>
            内容
            <textarea rows={8} value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} />
          </label>
          <div className="button-row">
            <button className="btn primary" type="submit">保存</button>
            {form.id ? (
              <button className="btn danger" type="button" onClick={() => remove().catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : '删除失败'))}>
                {confirmDelete ? '确认删除' : '删除'}
              </button>
            ) : null}
          </div>
          {message ? <Notice>{message}</Notice> : null}
        </form>
      </div>
    </Page>
  )
}
