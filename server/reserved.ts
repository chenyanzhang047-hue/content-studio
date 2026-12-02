import { writesEnabled } from './access.js'
import { HttpError } from './errors.js'
import {
  activeClient,
  buildDraftPrompt,
  deepseekConfigured,
  parseDraftJson,
  type LlmDraft,
} from './llm.js'

export interface ReservedCall {
  connected: boolean
  state: string
  name: string
  detail: string
  provider?: string
  draft?: LlmDraft
}

/**
 * 四个预留接口共用这一个入口。
 * 成片 / 浏览器 / 排名仍不访问网络。
 * 模型出稿在配置 DEEPSEEK_API_KEY 且本机可写时调用 DeepSeek；否则回落本地模板说明。
 */
export function reservedInterface(name: string, detail: string, connected = false): ReservedCall {
  return { connected, state: connected ? '已配置' : '接口未接', name, detail }
}

/**
 * 模型出稿。
 * 用途：按知识库和学习记录写出一条稿，不另造事实。
 * 何时调用：今日内容试调用 / 生成路径探测；正式批次仍可回落模板。
 * 输入：knowledgeEntries, learnedPatterns, platform, account, keywords, geoConstraints
 * 输出：title, secondaryTitle, body, imageBrief, videoScript（15–60 秒）
 * 失败：无密钥时不请求模型。有密钥但只读不发起外呼。超时、缺字段时返回失败说明，不改已有稿。
 * 仍由人工：小红书、视频号、抖音每天 30 条仍由员工下载后发布。
 */
export async function draftWithModel(body: unknown = {}): Promise<ReservedCall> {
  const input = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  if (!deepseekConfigured()) {
    return {
      connected: false,
      state: '接口未接 · 本地模板',
      name: '模型出稿',
      provider: 'offline-template',
      detail:
        '未配置 DEEPSEEK_API_KEY。今日内容仍用本地模板。在 .env 写入密钥后重启，本机可写模式下才会请求 DeepSeek，并返回 title、secondaryTitle、body、imageBrief、videoScript。',
    }
  }

  if (!writesEnabled()) {
    return {
      connected: true,
      state: '已配置 · 只读未调用',
      name: '模型出稿',
      provider: activeClient.id,
      detail:
        '已检测到 DEEPSEEK_API_KEY，公开只读演示不会外呼。本机设置 CONTENT_STUDIO_WRITABLE 与 WRITE_TOKEN 后，试调用才会真正出稿。',
    }
  }

  try {
    const prompt = buildDraftPrompt({
      knowledgeEntries: input.knowledgeEntries,
      learnedPatterns: input.learnedPatterns,
      platform: input.platform ?? '小红书',
      account: input.account ?? '沙行记-01',
      keywords: input.keywords ?? ['沙行记', '戈壁徒步', '敦煌'],
      geoConstraints: input.geoConstraints ?? '不编造未提供的线路与保障事实',
    })
    const raw = await activeClient.complete(prompt)
    const draft = parseDraftJson(raw)
    return {
      connected: true,
      state: '已接通 DeepSeek',
      name: '模型出稿',
      provider: activeClient.id,
      detail: '已按约定字段返回一稿；未写入数据库。正式批次仍可继续用模板，或后续改为读取此路径。',
      draft,
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : '模型出稿失败'
    return {
      connected: true,
      state: '已配置 · 调用失败',
      name: '模型出稿',
      provider: activeClient.id,
      detail: `${message}。已回落说明：不覆盖已有稿件，请检查密钥、额度或网络后重试。`,
    }
  }
}

export function encodeClip(seconds: number): ReservedCall {
  if (!Number.isInteger(seconds) || seconds < 15 || seconds > 60) {
    throw new HttpError(400, '成片时长要在 15 到 60 秒，不能超过 60 秒')
  }
  return reservedInterface(
    '成片编码',
    '没有调用 ffmpeg，没有生成视频文件。下一阶段再接编码。接上之后才会返回 localFilePath。',
  )
}

export function publishInBrowser(): ReservedCall {
  return reservedInterface(
    '浏览器登录发布',
    '没有打开浏览器，也没有登录。接上之后才会返回 published 或 blocked。',
  )
}

export function queryLiveRank(): ReservedCall {
  return reservedInterface(
    '实时排名',
    '没有抓取搜索或问答结果。接上之后才会返回 rank；问答源还会返回 searchVolume 和 answerRank。',
  )
}
