import { useState } from 'react'
import { OPS_SPECS } from '../../ops/specs'
import { titleOf } from '../../ops/nav'
import { useOps } from '../../ops/useOps'
import { OpsHead, OpsNote, OpsPanel, OpsTable, OpsTag, OpsToast, downloadText } from '../../ops/widgets'

export function SpecPage({ page }: { page: string }) {
  const def = OPS_SPECS[page]
  const { state, update, toast, notice } = useOps()
  const fields = def[1].split(',')
  const [values, setValues] = useState<string[]>(() => state.config[page] || fields.map(() => ''))
  const rows = state.records[page] || []
  const samples = def[2].split('|')
  const headers = [...def[3].split(','), '操作']

  if (!def) return <OpsNote>未找到该功能配置。</OpsNote>

  return (
    <div>
      <OpsHead
        title={titleOf(page)}
        lede={`${def[0]} · 独立功能配置及记录管理`}
        actions={<button type="button" className="btn alt" onClick={() => downloadText(`${titleOf(page)}.json`, JSON.stringify(rows, null, 2), 'application/json')}>导出记录</button>}
      />
      {toast ? <OpsToast>{toast}</OpsToast> : null}
      <OpsPanel title="任务及参数配置">
        <div className="formgrid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 14 }}>
          {fields.map((label, i) => (
            <div className="field" key={label}>
              <label>{label}</label>
              <input
                value={values[i] || ''}
                placeholder={`请输入${label}`}
                onChange={(e) => {
                  const next = [...values]
                  next[i] = e.target.value
                  setValues(next)
                }}
              />
            </div>
          ))}
        </div>
        <div className="toolbar" style={{ marginTop: 16 }}>
          <button
            type="button"
            className="btn"
            onClick={() => {
              update((s) => { s.config[page] = values })
              notice('配置已保存至本地原型。')
            }}
          >
            保存配置
          </button>
          <button
            type="button"
            className="btn alt"
            onClick={() => {
              if (!values[0]) {
                notice('请先填写第一项。')
                return
              }
              update((s) => {
                s.records[page] = [...(s.records[page] || []), [...values]]
                s.config[page] = [...values]
              })
              notice('记录已新增。')
            }}
          >
            新增模拟记录
          </button>
        </div>
      </OpsPanel>
      <div className="spacer" />
      <OpsPanel title="记录列表">
        <OpsTable
          headers={headers}
          rows={[
            ...samples.map((x) => [x, '示例', '待核验', <OpsTag tone="warn">模拟</OpsTag>, '—']),
            ...rows.map((r, i) => [
              r[0],
              r[1] || '',
              r[2] || '',
              <OpsTag tone="ok">已登记</OpsTag>,
              <button
                key={i}
                type="button"
                className="link"
                onClick={() => {
                  update((s) => { s.records[page].splice(i, 1) })
                }}
              >
                删除
              </button>,
            ]),
          ]}
        />
        <OpsNote>本页为配置与记录交互原型，不调用真实外部服务；示例指标不可作为实际运营数据。</OpsNote>
      </OpsPanel>
    </div>
  )
}
