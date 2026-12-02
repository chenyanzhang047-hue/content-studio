import { reservedContract, type ReservedContract } from '../shared/reserved'
import type { MetaInfo } from '../shared/types'
import { useGet } from './ui'

function fields(items: ReservedContract['inputs']): string {
  return items.map((item) => `${item.label} ${item.name}`).join('、')
}

function llmTag(meta: MetaInfo | null): { label: string; tone: string } {
  if (!meta) return { label: '检测中', tone: 'off' }
  if (meta.llmMode === 'deepseek') return { label: '已接通 DeepSeek', tone: 'ok' }
  if (meta.llmMode === 'deepseek-readonly' || meta.llmConfigured) return { label: '已配置 · 只读未调用', tone: 'warn' }
  return { label: '本地模板回落', tone: 'off' }
}

export function ContractNote({ id }: { id: ReservedContract['id'] }) {
  const item = reservedContract(id)
  const meta = useGet<MetaInfo>('/api/meta')
  const status = id === 'llm' ? llmTag(meta.data) : { label: '接口未接', tone: 'off' }
  return (
    <details className="contract block">
      <summary>
        <span>{item.title}</span>
        <span className={`tag ${status.tone}`}>{status.label}</span>
      </summary>
      <dl>
        <dt>用途</dt>
        <dd>{item.purpose}</dd>
        <dt>何时调用</dt>
        <dd>{item.when}</dd>
        <dt>输入</dt>
        <dd>{fields(item.inputs)}</dd>
        <dt>输出</dt>
        <dd>{fields(item.outputs)}</dd>
        <dt>失败时</dt>
        <dd>{item.failure}</dd>
        <dt>仍由人工</dt>
        <dd>{item.manual}</dd>
        {id === 'llm' && meta.data ? (
          <>
            <dt>当前引擎</dt>
            <dd>
              {meta.data.llm}
              {meta.data.llmConfigured ? '（已配置 DEEPSEEK_API_KEY）' : '（未配置密钥，走离线模板）'}
            </dd>
          </>
        ) : null}
      </dl>
    </details>
  )
}
