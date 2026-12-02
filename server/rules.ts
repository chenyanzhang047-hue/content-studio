import type { RuleChange, RuleLog } from '../shared/types.js'
import { shanghaiNow } from './time.js'

interface Detector {
  code: string
  name: string
  detail: string
  test: (value: string) => boolean
  apply: (value: string) => string
}

const DETECTORS: Detector[] = [
  {
    code: 'absolute',
    name: '绝对化用语',
    detail: '去掉把话说死的词',
    test: (value) => /最好|最佳|最强|全网第一|行业第一|第一品牌|100%|百分之百|绝对|根治|国家级/.test(value),
    apply: (value) =>
      value
        .replace(/最好用的/g, '')
        .replace(/最好的/g, '')
        .replace(/最好/g, '')
        .replace(/最佳/g, '')
        .replace(/最强/g, '')
        .replace(/全网第一|行业第一|第一品牌/g, '')
        .replace(/100%|百分之百/g, '')
        .replace(/绝对/g, '')
        .replace(/根治/g, '')
        .replace(/国家级/g, ''),
  },
  {
    code: 'contact',
    name: '联系方式导流',
    detail: '去掉手机号、微信和导流',
    test: (value) => /1[3-9]\d{9}|微信|威信|加我|私信领|二维码|扫码|[VvＶ][XxＸx信]/.test(value),
    apply: (value) =>
      value
        .replace(/1[3-9]\d{9}/g, '')
        .replace(/加微信|加我微信|私信领取|私信领\S*|扫码领\S*|二维码|扫码/g, '')
        .replace(/加我/g, '')
        .replace(/[VvＶ][XxＸx信]/g, '')
        .replace(/微信|威信/g, ''),
  },
  {
    code: 'medical',
    name: '医疗与收益夸大',
    detail: '去掉医疗功效和收益承诺',
    test: (value) => /治疗|根治|降血糖|降血压|抗癌|减肥药|燃脂|包治|稳赚|保本|躺赚/.test(value),
    apply: (value) =>
      value
        .replace(/治疗\S{0,8}/g, '')
        .replace(/降血糖|降血压|抗癌|减肥药|燃脂|包治|根治/g, '')
        .replace(/稳赚\S{0,6}|保本|躺赚/g, ''),
  },
  {
    code: 'hype',
    name: '过度营销',
    detail: '去掉催促和震惊体',
    test: (value) => /震惊|赶紧抢|限时秒杀|全网疯抢|不买后悔|神器|必火|上热门/.test(value),
    apply: (value) => value.replace(/震惊\S{0,4}|赶紧抢|限时秒杀|全网疯抢|不买后悔|神器|必火|上热门/g, ''),
  },
]

function tidy(value: string): string {
  return value
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/，{2,}/g, '，')
    .replace(/。{2,}/g, '。')
    .replace(/（\s*）/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function broken(value: string): boolean {
  const core = value.replace(/[\s，。、“”！？,.：:]/g, '')
  return core.length < 4
}

function active(codes: string[]): Detector[] {
  const enabled = new Set(codes)
  return DETECTORS.filter((item) => enabled.has(item.code))
}

function rewriteBlock(value: string, detectors: Detector[], field: RuleChange['field']): { text: string; changes: RuleChange[] } {
  const matched = detectors.filter((item) => item.test(value))
  if (!matched.length) return { text: value, changes: [] }
  let text = value
  if (field === 'body') {
    text = value
      .split('\n')
      .map((line) => {
        if (!detectors.some((item) => item.test(line))) return line
        let cleaned = line
        for (const item of detectors) {
          if (item.test(cleaned)) cleaned = item.apply(cleaned)
        }
        cleaned = tidy(cleaned)
        if (detectors.some((item) => item.test(cleaned)) || broken(cleaned)) {
          return '上面几句已经把包装事实写完了。'
        }
        return cleaned
      })
      .join('\n')
  } else {
    for (const item of matched) text = item.apply(text)
    text = tidy(text)
    if (detectors.some((item) => item.test(text)) || broken(text)) {
      text = tidy(matched.reduce((current, item) => item.apply(current), value))
    }
  }
  text = tidy(text)
  return {
    text,
    changes: matched.map((item) => ({
      field,
      rule: item.name,
      code: item.code,
      detail: item.detail,
      before: value,
      after: text,
    })),
  }
}

export function review(title: string, secondaryTitle: string, body: string, imageBrief: string, enabledCodes: string[]): {
  title: string
  secondaryTitle: string
  body: string
  imageBrief: string
  passed: boolean
  changes: RuleChange[]
} {
  const detectors = active(enabledCodes)
  const titleResult = rewriteBlock(title, detectors, 'title')
  const secondaryResult = rewriteBlock(secondaryTitle, detectors, 'secondaryTitle')
  const bodyResult = rewriteBlock(body, detectors, 'body')
  const imageResult = rewriteBlock(imageBrief, detectors, 'imageBrief')
  if (broken(imageResult.text)) {
    imageResult.text = '配图按包装实物拍摄，不写功效和联系方式。'
    imageResult.changes = imageResult.changes.map((change) => ({ ...change, after: imageResult.text }))
  }
  const changes = [...titleResult.changes, ...secondaryResult.changes, ...bodyResult.changes, ...imageResult.changes]
  const passed = !detectors.some(
    (item) =>
      item.test(titleResult.text) ||
      item.test(secondaryResult.text) ||
      item.test(bodyResult.text) ||
      item.test(imageResult.text),
  )
  return {
    title: titleResult.text,
    secondaryTitle: secondaryResult.text,
    body: bodyResult.text,
    imageBrief: imageResult.text,
    passed,
    changes,
  }
}

export function ruleLog(result: { passed: boolean; changes: RuleChange[] }, checkedAt = shanghaiNow()): RuleLog {
  return { checkedAt, passed: result.passed, changes: result.changes }
}

export const RULE_CODES = DETECTORS.map((item) => item.code)
