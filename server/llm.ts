/**
 * 模型出稿的扩展点。本版不会调用 complete()，也不会访问网络。
 * 正文由 server/generate.ts 的模板拼出。接上之后只在 complete(prompt) 里请求模型，
 * 再让 composeDraft 读取返回值。
 *
 * 用途：按知识库和学习记录写出一条稿，不另造事实。
 * 何时调用：今日内容生成或重算时。
 * 输入：knowledgeEntries, learnedPatterns, platform, account, keywords, geoConstraints
 * 输出：title, secondaryTitle, body, imageBrief, videoScript（15–60 秒）
 * 失败：未接时不请求模型。接上之后超时、缺字段或脚本超时长，这条保持草稿，不覆盖已改稿。
 * 仍由人工：小红书、视频号、抖音每天 30 条仍由员工下载后发布。
 */
export interface LlmClient {
  id: string
  complete(prompt: string): Promise<string>
}

export const activeClient: LlmClient = {
  id: 'offline-template',
  async complete() {
    throw new Error('本版使用本地模板出稿，没有调用模型接口。')
  },
}
