import { reservedContract, type ReservedContract } from '../shared/reserved'

function fields(items: ReservedContract['inputs']): string {
  return items.map((item) => `${item.label} ${item.name}`).join('、')
}

export function ContractNote({ id }: { id: ReservedContract['id'] }) {
  const item = reservedContract(id)
  return (
    <section className="card block contract">
      <div className="row-between">
        <h2>{item.title}</h2>
        <span className="pill off">接口未接</span>
      </div>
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
      </dl>
    </section>
  )
}
