export const MATRIX = [
  { code: 'xhs', name: '小红书' },
  { code: 'channels', name: '视频号' },
  { code: 'douyin', name: '抖音' },
] as const

export const CATALOG = [
  { code: 'wechat', name: '公众号' },
  { code: 'kuaichuan', name: '360快传号' },
  { code: 'zhihu', name: '知乎' },
  { code: 'douban', name: '豆瓣' },
  { code: 'bilibili', name: 'B站' },
  { code: 'yidian', name: '一点资讯' },
  { code: 'site', name: '官网' },
  { code: 'oasis', name: '绿洲' },
  { code: 'weibo', name: '微博' },
  { code: 'dongfang', name: '东方号' },
  { code: 'jike', name: '即刻' },
  { code: 'toutiao', name: '今日头条' },
  { code: 'qutoutiao', name: '趣头条' },
  { code: 'baijia', name: '百家号' },
  { code: 'jianshu', name: '简书' },
  { code: 'csdn', name: 'CSDN' },
  { code: 'netease', name: '网易号' },
  { code: 'juejin', name: '掘金' },
  { code: 'sohu', name: '搜狐号' },
  { code: 'cnblogs', name: '博客园' },
  { code: 'omqq', name: '腾讯内容开放平台' },
  { code: 'oschina', name: '开源中国' },
  { code: 'qqom', name: '企鹅号' },
  { code: 'segmentfault', name: 'SegmentFault' },
  { code: 'mafengwo', name: '马蜂窝' },
] as const

/** 后台展示顺序，和需求里的平台名单一致。 */
export const PLATFORM_LIST = [
  { code: 'xhs', name: '小红书', tier: 'matrix' },
  { code: 'channels', name: '视频号', tier: 'matrix' },
  { code: 'wechat', name: '公众号', tier: 'catalog' },
  { code: 'douyin', name: '抖音', tier: 'matrix' },
  ...CATALOG.filter((item) => item.code !== 'wechat').map((item) => ({ code: item.code, name: item.name, tier: 'catalog' as const })),
] as const

export const ALL_PLATFORMS = [...MATRIX, ...CATALOG]

export const PHONE_COUNT = 10

export function phoneLabel(slot: number): string {
  return `手机 ${slot}`
}

export type MatrixCode = (typeof MATRIX)[number]['code']

export const SOURCES = [
  { name: '百度', kind: 'search' },
  { name: '360', kind: 'search' },
  { name: '神马', kind: 'search' },
  { name: '搜狗', kind: 'search' },
  { name: '豆包', kind: 'ai' },
  { name: '扣子', kind: 'ai' },
  { name: 'DeepSeek', kind: 'ai' },
  { name: '千问', kind: 'ai' },
  { name: 'Kimi', kind: 'ai' },
  { name: '元宝', kind: 'ai' },
] as const

export type SourceKind = 'search' | 'ai'

export const KIND_LABEL: Record<string, string> = {
  product_fact: '产品事实',
  tone: '语气',
  forbidden: '禁用说法',
  keyword: '关键词',
  brand_term: '品牌词',
}

export const SCOPE_LABEL: Record<string, string> = {
  dune: '沙丘日线',
  camp: '戈壁营地',
  oasis: '绿洲补给',
  brand: '品牌',
  all: '全部',
}

export const ITEM_STATUS: Record<string, string> = {
  draft: '草稿',
  ready: '可发布',
  edited: '已修改',
  published: '已发布',
}

export function platformName(code: string): string {
  return ALL_PLATFORMS.find((item) => item.code === code)?.name ?? code
}

export function isMatrix(code: string): code is MatrixCode {
  return MATRIX.some((item) => item.code === code)
}
