export interface ContractField {
  name: string
  label: string
}

export interface ReservedContract {
  id: 'llm' | 'render' | 'browser' | 'ranks'
  title: string
  purpose: string
  when: string
  inputs: ContractField[]
  outputs: ContractField[]
  failure: string
  manual: string
}

const MANUAL = '小红书、视频号、抖音每天 30 条仍由员工下载后发布，不从这些接口自动发出去。'

export const RESERVED_CONTRACTS: ReservedContract[] = [
  {
    id: 'llm',
    title: '模型出稿',
    purpose: '按知识库和学习记录写出一条可发布的稿，不另造事实。',
    when: '在总览「试调用」或「今日内容」探测模型出稿时。配置 DEEPSEEK_API_KEY 且本机可写时走 DeepSeek；否则回落本地模板。',
    inputs: [
      { name: 'knowledgeEntries', label: '知识库条目' },
      { name: 'learnedPatterns', label: '学习记录' },
      { name: 'platform', label: '平台' },
      { name: 'account', label: '账号' },
      { name: 'keywords', label: '关键词' },
      { name: 'geoConstraints', label: 'GEO 约束' },
    ],
    outputs: [
      { name: 'title', label: '标题' },
      { name: 'secondaryTitle', label: '副标题' },
      { name: 'body', label: '正文' },
      { name: 'imageBrief', label: '配图说明' },
      { name: 'videoScript', label: '视频脚本（15–60 秒）' },
    ],
    failure: '无密钥时不请求模型，继续用本地模板。有密钥但只读演示不外呼。接上之后若超时、缺字段，这条保持草稿说明，不覆盖员工已改过的稿。',
    manual: MANUAL,
  },
  {
    id: 'render',
    title: '成片编码',
    purpose: '把本地分镜、口播和风格编成一条成片。',
    when: '在视频工作台对某一条点「编码成片」时。只处理这一条的本地素材。',
    inputs: [
      { name: 'localClips', label: '本地片段' },
      { name: 'style', label: '风格' },
      { name: 'voiceoverText', label: '口播文本' },
      { name: 'bridgeScenes', label: '衔接场景' },
      { name: 'filter', label: '滤镜' },
      { name: 'color', label: '色彩' },
      { name: 'size', label: '尺寸' },
      { name: 'maxDurationSec', label: '最长 60 秒' },
    ],
    outputs: [{ name: 'localFilePath', label: '本地文件路径（接上之后才有）' }],
    failure: '超过 60 秒直接拒绝，不调用 ffmpeg。未接时不生成视频文件，只保留分镜说明。',
    manual: MANUAL,
  },
  {
    id: 'browser',
    title: '浏览器登录发布',
    purpose: '打开浏览器，登录对应账号，填好必填项后发布。',
    when: '在浏览器发布页对名单里的平台点「按流程试一次」时。矩阵三个平台的 30 个账号不进入这条。',
    inputs: [
      { name: 'platform', label: '平台' },
      { name: 'account', label: '账号' },
      { name: 'title', label: '标题' },
      { name: 'secondaryTitle', label: '副标题' },
      { name: 'body', label: '正文' },
      { name: 'mediaPaths', label: '图片或视频路径' },
      { name: 'extraFields', label: '平台必填项' },
      { name: 'scheduledTime', label: '计划时间' },
      { name: 'dailyCap', label: '每日上限' },
    ],
    outputs: [
      { name: 'published', label: '已发布' },
      { name: 'blocked', label: '被拦住' },
    ],
    failure: '未接时不打开浏览器，也不登录。接上之后登录失败、缺必填，或当日已达 dailyCap，返回 blocked，不发出去。',
    manual: MANUAL,
  },
  {
    id: 'ranks',
    title: '实时排名',
    purpose: '按关键词和 IP / 地区查搜索名次；问答源还要搜索量和回答名次。',
    when: '在排名登记点「拉取实时排名」时。手写「写入记录」不走这条。',
    inputs: [
      { name: 'keyword', label: '关键词' },
      { name: 'region', label: 'IP 或地区' },
      { name: 'source', label: '来源：百度、360、神马、搜狗，或豆包、扣子、DeepSeek、千问、Kimi、元宝' },
    ],
    outputs: [
      { name: 'rank', label: '名次' },
      { name: 'searchVolume', label: '搜索量（问答源）' },
      { name: 'answerRank', label: '回答名次（问答源）' },
    ],
    failure: '未接时不抓取，表格只保留手记。来源不在目录里则拒绝。问答源缺 searchVolume 或 answerRank 视为失败，不改已有手记。',
    manual: MANUAL,
  },
]

export function reservedContract(id: ReservedContract['id']): ReservedContract {
  const found = RESERVED_CONTRACTS.find((item) => item.id === id)
  if (!found) throw new Error(`没有这份接口约定：${id}`)
  return found
}
