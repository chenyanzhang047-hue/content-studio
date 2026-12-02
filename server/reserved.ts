import { HttpError } from './errors.js'

export interface ReservedCall {
  connected: false
  state: '接口未接'
  name: string
  detail: string
}

/**
 * 四个预留接口共用这一个入口。
 * 不访问网络，不启动浏览器，不调用 ffmpeg，不请求模型。
 *
 * 模型出稿 draftWithModel
 * 用途：按知识库和学习记录写出一条稿，不另造事实。
 * 何时调用：今日内容生成或重算时。现在仍用本地模板。
 * 输入：knowledgeEntries, learnedPatterns, platform, account, keywords, geoConstraints
 * 输出：title, secondaryTitle, body, imageBrief, videoScript（15–60 秒）
 * 失败：未接时不请求模型。接上之后超时、缺字段或脚本超时长，这条保持草稿，不覆盖已改稿。
 * 仍由人工：小红书、视频号、抖音每天 30 条仍由员工下载后发布。
 *
 * 成片编码 encodeClip
 * 用途：把本地分镜、口播和风格编成一条成片。
 * 何时调用：视频工作台点「编码成片」。
 * 输入：localClips, style, voiceoverText, bridgeScenes, filter, color, size, maxDurationSec
 * 输出：接上之后返回 localFilePath。
 * 失败：超过 60 秒直接拒绝，不调用 ffmpeg。未接时不生成视频文件。
 * 仍由人工：同上，30 条矩阵稿员工下载。
 *
 * 浏览器登录发布 publishInBrowser
 * 用途：打开浏览器，登录账号，填必填项后发布。
 * 何时调用：浏览器发布页点「按流程试一次」。矩阵 30 个账号不进入。
 * 输入：platform, account, title, secondaryTitle, body, mediaPaths, extraFields, scheduledTime, dailyCap
 * 输出：published 或 blocked。
 * 失败：未接时不打开浏览器、不登录。接上之后登录失败、缺必填或已达 dailyCap，返回 blocked。
 * 仍由人工：同上，30 条矩阵稿员工下载。
 *
 * 实时排名 queryLiveRank
 * 用途：按关键词和 IP / 地区查名次；问答源还要搜索量和回答名次。
 * 何时调用：排名登记点「拉取实时排名」。手写记录不走这里。
 * 输入：keyword, region, source（百度、360、神马、搜狗，或豆包、扣子、DeepSeek、千问、Kimi、元宝）
 * 输出：rank；问答源另给 searchVolume 和 answerRank。
 * 失败：未接时不抓取。来源不在目录里则拒绝。问答源缺搜索量或回答名次视为失败，不改已有手记。
 * 仍由人工：同上，30 条矩阵稿员工下载。
 */
export function reservedInterface(name: string, detail: string): ReservedCall {
  return { connected: false, state: '接口未接', name, detail }
}

/**
 * 模型出稿。
 * 用途：按知识库和学习记录写出一条稿，不另造事实。
 * 何时调用：今日内容生成或重算时。现在仍用本地模板。
 * 输入：knowledgeEntries, learnedPatterns, platform, account, keywords, geoConstraints
 * 输出：title, secondaryTitle, body, imageBrief, videoScript（15–60 秒）
 * 失败：未接时不请求模型。接上之后超时、缺字段或脚本超时长，这条保持草稿，不覆盖已改稿。
 * 仍由人工：小红书、视频号、抖音每天 30 条仍由员工下载后发布。
 */
export function draftWithModel(): ReservedCall {
  return reservedInterface('模型出稿', '没有请求模型。今日内容仍用本地模板。接上之后才会返回 title、secondaryTitle、body、imageBrief、videoScript。')
}

/**
 * 成片编码。
 * 用途：把本地分镜、口播和风格编成一条成片。
 * 何时调用：视频工作台点「编码成片」。
 * 输入：localClips, style, voiceoverText, bridgeScenes, filter, color, size, maxDurationSec
 * 输出：接上之后返回 localFilePath。
 * 失败：超过 60 秒直接拒绝，不调用 ffmpeg。未接时不生成视频文件。
 * 仍由人工：小红书、视频号、抖音每天 30 条仍由员工下载后发布。
 */
export function encodeClip(seconds: number): ReservedCall {
  if (!Number.isInteger(seconds) || seconds < 15 || seconds > 60) {
    throw new HttpError(400, '成片时长要在 15 到 60 秒，不能超过 60 秒')
  }
  return reservedInterface('成片编码', '没有调用 ffmpeg，没有生成视频文件。接上之后才会返回 localFilePath。')
}

/**
 * 浏览器登录发布。
 * 用途：打开浏览器，登录账号，填必填项后发布。
 * 何时调用：浏览器发布页点「按流程试一次」。矩阵 30 个账号不进入。
 * 输入：platform, account, title, secondaryTitle, body, mediaPaths, extraFields, scheduledTime, dailyCap
 * 输出：published 或 blocked。
 * 失败：未接时不打开浏览器、不登录。接上之后登录失败、缺必填或已达 dailyCap，返回 blocked。
 * 仍由人工：小红书、视频号、抖音每天 30 条仍由员工下载后发布。
 */
export function publishInBrowser(): ReservedCall {
  return reservedInterface('浏览器登录发布', '没有打开浏览器，也没有登录。接上之后才会返回 published 或 blocked。')
}

/**
 * 实时排名。
 * 用途：按关键词和 IP / 地区查名次；问答源还要搜索量和回答名次。
 * 何时调用：排名登记点「拉取实时排名」。手写记录不走这里。
 * 输入：keyword, region, source（百度、360、神马、搜狗，或豆包、扣子、DeepSeek、千问、Kimi、元宝）
 * 输出：rank；问答源另给 searchVolume 和 answerRank。
 * 失败：未接时不抓取。来源不在目录里则拒绝。问答源缺搜索量或回答名次视为失败，不改已有手记。
 * 仍由人工：小红书、视频号、抖音每天 30 条仍由员工下载后发布。
 */
export function queryLiveRank(): ReservedCall {
  return reservedInterface('实时排名', '没有抓取搜索或问答结果。接上之后才会返回 rank；问答源还会返回 searchVolume 和 answerRank。')
}
