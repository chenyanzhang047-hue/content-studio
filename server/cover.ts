import { platformName } from '../shared/catalog.js'

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function wrap(value: string, size: number): string[] {
  const chars = [...value]
  const lines: string[] = []
  for (let i = 0; i < chars.length && lines.length < 3; i += size) {
    lines.push(chars.slice(i, i + size).join(''))
  }
  return lines
}

const ACCENT: Record<string, string> = {
  xhs: '#5F8F7A',
  channels: '#3E6B58',
  douyin: '#7AA894',
}

export function coverSvg(input: {
  title: string
  platformCode: string
  slot: number
  keyword: string
}): string {
  const accent = ACCENT[input.platformCode] ?? '#5F8F7A'
  const lines = wrap(input.title, 9)
  const text = lines
    .map(
      (line, index) =>
        `<text x="86" y="${250 + index * 64}" font-size="46" font-family="WenQuanYi Micro Hei, Noto Sans CJK SC, sans-serif" fill="#1c2420">${esc(line)}</text>`,
    )
    .join('')
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1440" viewBox="0 0 1080 1440">
  <rect width="1080" height="1440" fill="#ffffff"/>
  <rect width="28" height="1440" fill="${accent}"/>
  <circle cx="860" cy="1120" r="180" fill="#d7e6df"/>
  <circle cx="900" cy="1160" r="110" fill="#ffffff" stroke="#1c2420" stroke-width="8"/>
  <text x="86" y="120" font-size="28" font-family="WenQuanYi Micro Hei, Noto Sans CJK SC, sans-serif" fill="${accent}">${esc(platformName(input.platformCode))} · 账号 ${input.slot}</text>
  <text x="86" y="168" font-size="22" font-family="WenQuanYi Micro Hei, Noto Sans CJK SC, sans-serif" fill="#5c6b64">竹青堂 · 本地封面占位</text>
  ${text}
  <rect x="86" y="470" rx="18" ry="18" width="${Math.min(520, 48 + [...input.keyword].length * 28)}" height="52" fill="${accent}"/>
  <text x="110" y="504" font-size="24" font-family="WenQuanYi Micro Hei, Noto Sans CJK SC, sans-serif" fill="#fffaf3">${esc(input.keyword)}</text>
  <text x="86" y="1320" font-size="22" font-family="WenQuanYi Micro Hei, Noto Sans CJK SC, sans-serif" fill="#6d6256">可下载 SVG，不是实拍成片</text>
</svg>`
}
