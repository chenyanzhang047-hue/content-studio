export interface EditSnapshot {
  title: string
  secondaryTitle: string
  body: string
  keywords: string[]
}

function len(value: string): number {
  return [...value].length
}

export function classifyEdit(before: EditSnapshot, after: EditSnapshot): { note: string; tags: string[] } {
  const tags: string[] = []
  const bits: string[] = []
  if (len(after.title) < len(before.title)) {
    tags.push('shorter_title')
    bits.push('标题缩短')
  } else if (len(after.title) > len(before.title)) {
    tags.push('longer_title')
    bits.push('标题加长')
  }
  if (after.secondaryTitle !== before.secondaryTitle) {
    if (len(after.secondaryTitle) < len(before.secondaryTitle)) {
      tags.push('shorter_title')
      bits.push('副标题缩短')
    } else {
      bits.push('副标题有调整')
    }
  }
  const beforeKeyword = before.keywords[0] ?? ''
  const afterKeyword = after.keywords[0] ?? ''
  if (afterKeyword && after.title.startsWith(afterKeyword) && beforeKeyword && !before.title.startsWith(beforeKeyword)) {
    tags.push('keyword_front')
    bits.push('关键词移到标题开头')
  }
  if (before.keywords.join('、') !== after.keywords.join('、')) {
    tags.push('keyword_edit')
    bits.push('关键词有调整')
  }
  if (len(after.body) + 12 < len(before.body)) {
    tags.push('shorter_body')
    bits.push('正文缩短')
  } else if (len(after.body) > len(before.body) + 12) {
    tags.push('longer_body')
    bits.push('正文加长')
  }
  const risky = /最好|100%|绝对|震惊|治疗|稳赚|限时秒杀|神器|！/
  const beforeText = before.title + before.secondaryTitle + before.body
  const afterText = after.title + after.secondaryTitle + after.body
  if (risky.test(beforeText) && !risky.test(afterText)) {
    tags.push('softer_claim', 'calmer_tone')
    bits.push('说法改温和')
  }
  if (!bits.length) {
    tags.push('wording')
    bits.push('文字有改动，语气保持克制')
  }
  return { note: bits.join('，'), tags: [...new Set(tags)] }
}

export function applyPatternTags(title: string, body: string, keyword: string, tags: Set<string>): { title: string; body: string } {
  let nextTitle = title
  let nextBody = body
  if (tags.has('calmer_tone')) {
    nextTitle = nextTitle.replace(/！/g, '').replace(/真的很/g, '')
    nextBody = nextBody.replace(/！/g, '').replace(/真的很/g, '')
  }
  if (tags.has('keyword_front') && keyword && nextTitle.includes(keyword) && !nextTitle.startsWith(keyword)) {
    const rest = nextTitle.replace(keyword, '').replace(/^[：:\s]+/, '')
    nextTitle = rest ? `${keyword}：${rest}` : keyword
  }
  if (tags.has('shorter_title') && [...nextTitle].length > 20) {
    const cut = [...nextTitle].slice(0, 20).join('').replace(/[：:\s]+$/, '')
    nextTitle = cut.startsWith(keyword) ? cut : keyword
  }
  return { title: nextTitle, body: nextBody }
}
