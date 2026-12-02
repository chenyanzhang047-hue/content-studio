/**
 * 模型出稿客户端。
 * 有 DEEPSEEK_API_KEY 时走 DeepSeek Chat；否则保持 offline-template，不访问网络。
 *
 * 用途：按知识库和学习记录写出一条稿，不另造事实。
 * 输入：knowledgeEntries, learnedPatterns, platform, account, keywords, geoConstraints
 * 输出：title, secondaryTitle, body, imageBrief, videoScript（15–60 秒）
 */

export interface LlmDraft {
  title: string
  secondaryTitle: string
  body: string
  imageBrief: string
  videoScript: string
}

export interface LlmClient {
  id: string
  configured: boolean
  complete(prompt: string): Promise<string>
}

const DEFAULT_BASE = 'https://api.deepseek.com'
const DEFAULT_MODEL = 'deepseek-chat'

export function deepseekApiKey(): string {
  return process.env.DEEPSEEK_API_KEY?.trim() ?? ''
}

export function deepseekConfigured(): boolean {
  return deepseekApiKey().length > 0
}

export function deepseekBaseUrl(): string {
  const raw = process.env.DEEPSEEK_BASE_URL?.trim() || DEFAULT_BASE
  return raw.replace(/\/$/, '')
}

export function deepseekModel(): string {
  return process.env.DEEPSEEK_MODEL?.trim() || DEFAULT_MODEL
}

const offlineClient: LlmClient = {
  id: 'offline-template',
  configured: false,
  async complete() {
    throw new Error('本版使用本地模板出稿，没有调用模型接口。')
  },
}

const deepseekClient: LlmClient = {
  id: deepseekModel(),
  configured: true,
  async complete(prompt: string): Promise<string> {
    const key = deepseekApiKey()
    if (!key) throw new Error('未配置 DEEPSEEK_API_KEY')
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 60_000)
    try {
      const response = await fetch(`${deepseekBaseUrl()}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: deepseekModel(),
          temperature: 0.4,
          messages: [
            {
              role: 'system',
              content:
                '你是沙行记内容工坊的出稿助手。只根据给定知识与约束写稿，不编造事实。只返回一个 JSON 对象，不要 Markdown 围栏，字段为 title、secondaryTitle、body、imageBrief、videoScript。body 需含至少一处以 ## 开头的二级标题行。videoScript 描述 15–60 秒竖屏分镜与口播。',
            },
            { role: 'user', content: prompt },
          ],
          response_format: { type: 'json_object' },
        }),
        signal: controller.signal,
      })
      if (!response.ok) {
        const text = await response.text().catch(() => '')
        throw new Error(`DeepSeek 请求失败（${response.status}）${text ? `：${text.slice(0, 200)}` : ''}`)
      }
      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>
      }
      const content = payload.choices?.[0]?.message?.content?.trim()
      if (!content) throw new Error('DeepSeek 返回空内容')
      return content
    } finally {
      clearTimeout(timer)
    }
  },
}

export const activeClient: LlmClient = deepseekConfigured() ? deepseekClient : offlineClient

export function buildDraftPrompt(input: {
  knowledgeEntries: unknown
  learnedPatterns: unknown
  platform: unknown
  account: unknown
  keywords: unknown
  geoConstraints: unknown
}): string {
  return [
    '请根据下列输入写出一条可发布短内容。',
    `platform: ${JSON.stringify(input.platform ?? '')}`,
    `account: ${JSON.stringify(input.account ?? '')}`,
    `keywords: ${JSON.stringify(input.keywords ?? [])}`,
    `geoConstraints: ${JSON.stringify(input.geoConstraints ?? '')}`,
    `knowledgeEntries: ${JSON.stringify(input.knowledgeEntries ?? [])}`,
    `learnedPatterns: ${JSON.stringify(input.learnedPatterns ?? [])}`,
    '要求：标题尽量以主关键词开头；正文引用知识条目原意，不写绝对化与导流话术；videoScript 标明时长在 15–60 秒。',
  ].join('\n')
}

export function parseDraftJson(raw: string): LlmDraft {
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
  let data: Record<string, unknown>
  try {
    data = JSON.parse(cleaned) as Record<string, unknown>
  } catch {
    throw new Error('模型返回不是合法 JSON')
  }
  const draft: LlmDraft = {
    title: String(data.title ?? '').trim(),
    secondaryTitle: String(data.secondaryTitle ?? '').trim(),
    body: String(data.body ?? '').trim(),
    imageBrief: String(data.imageBrief ?? '').trim(),
    videoScript: String(data.videoScript ?? '').trim(),
  }
  if (!draft.title || !draft.secondaryTitle || !draft.body || !draft.imageBrief || !draft.videoScript) {
    throw new Error('模型返回缺字段：需要 title、secondaryTitle、body、imageBrief、videoScript')
  }
  if (!draft.body.includes('## ')) {
    throw new Error('正文缺少二级标题（## ）')
  }
  return draft
}
