import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { strToU8, zipSync } from 'fflate'
import type { ContentItem, VideoPlan } from '../shared/types.js'
import { platformName } from '../shared/catalog.js'
import { writesEnabled } from './access.js'
import { projectRoot } from './db.js'

let ffmpegCached: boolean | null = null

export function ffmpegInstalled(): boolean {
  if (ffmpegCached !== null) return ffmpegCached
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' })
    ffmpegCached = true
  } catch {
    ffmpegCached = false
  }
  return ffmpegCached
}

/**
 * 成片编码的占位。这里只写分镜说明，不执行命令，不生成视频文件。
 *
 * 用途：把本地分镜、口播和风格编成一条成片。
 * 何时调用：视频工作台点「编码成片」。真正的拒绝超过 60 秒在 reserved.encodeClip。
 * 输入：localClips, style, voiceoverText, bridgeScenes, filter, color, size, maxDurationSec
 * 输出：接上之后返回 localFilePath。现在 storyboardFile 只是说明文本。
 * 失败：超过 60 秒直接拒绝，不调用 ffmpeg。未接时不生成视频文件。
 * 仍由人工：小红书、视频号、抖音每天 30 条仍由员工下载后发布。
 */
export function attachFfmpeg(plan: Omit<VideoPlan, 'ffmpeg'>, fileStem: string): VideoPlan {
  const available = ffmpegInstalled()
  const command = `ffmpeg -f concat -safe 0 -i shots.txt -t ${plan.durationSec} -vf scale=1080:-2 storyboard-preview.mp4`
  if (!available) {
    return {
      ...plan,
      ffmpeg: {
        available: false,
        skipped: true,
        executed: false,
        reason: '未检测到 ffmpeg，已跳过',
        storyboardFile: null,
        command: null,
      },
    }
  }
  const relative = `data/storyboards/${fileStem}.txt`
  const body = [
    '分镜钩子',
    '本文件只作说明，不会被执行，也不会生成视频。',
    '',
    '若以后把本地素材路径接进来，命令类似：',
    `# ${command}`,
    '',
    ...plan.shots.map((shot) => `${shot.at}｜${shot.visual}｜${shot.material}`),
    '',
    `转场：${plan.bridges.join(' / ')}`,
    `滤镜：${plan.style.filter}`,
    `色彩：${plan.style.color}`,
    `尺寸：${plan.style.size}`,
  ].join('\n')
  if (writesEnabled()) {
    const dir = path.join(projectRoot(), 'data', 'storyboards')
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(projectRoot(), relative), body, 'utf8')
  }
  return {
    ...plan,
    ffmpeg: {
      available: true,
      skipped: false,
      executed: false,
      reason: writesEnabled() ? '已写入分镜说明，未编码视频' : '公开演示只读，未写入分镜文件',
      storyboardFile: relative,
      command,
    },
  }
}

export function markdownPack(item: ContentItem): string {
  const plan = item.videoPlan
  const changes = item.ruleLog.changes.length
    ? item.ruleLog.changes.map((change) => `- ${change.rule}（${change.field}）：${change.detail}`).join('\n')
    : '- 预检通过，没有改写'
  const shots = plan.shots.map((shot) => `- ${shot.at} ${shot.visual}（${shot.material}）`).join('\n')
  return [
    `# ${item.title}`,
    '',
    item.secondaryTitle,
    '',
    `- 平台：${item.platformName}`,
    `- 账号：账号 ${item.accountSlot}`,
    `- 日期：${item.date}`,
    `- 关键词：${item.keywords.join('、')}`,
    `- 素材来源：本地素材`,
    '',
    '## 正文',
    '',
    item.body,
    '',
    '## 图片说明',
    '',
    item.imageBrief,
    '',
    '## 引用的知识库句子',
    '',
    ...item.usedFacts.map((fact) => `- ${fact}`),
    '',
    '## 视频分镜',
    '',
    `- 时长：${plan.durationSec} 秒`,
    `- 尺寸：${plan.style.size}`,
    `- 滤镜：${plan.style.filter}`,
    `- 色彩：${plan.style.color}`,
    `- 备注：${plan.style.note}`,
    `- 转场：${plan.bridges.join(' / ')}`,
    '',
    '### 口播',
    '',
    plan.voiceover,
    '',
    '### 脚本',
    '',
    plan.script,
    '',
    '### 镜头',
    '',
    shots,
    '',
    '## 预检',
    '',
    changes,
    '',
    '此包只在本地使用，不会登录或发布到任何平台。',
    '',
  ].join('\n')
}

export function zipPack(item: ContentItem): Buffer {
  const story = [
    `# ${item.title}`,
    '',
    `时长 ${item.videoPlan.durationSec} 秒 · ${item.videoPlan.style.size}`,
    `来源：本地素材`,
    `ffmpeg：${item.videoPlan.ffmpeg.reason}`,
    '',
    item.videoPlan.script,
    '',
    item.videoPlan.voiceover,
  ].join('\n')
  const check = item.ruleLog.changes.length
    ? item.ruleLog.changes
        .map((change) => `## ${change.rule}\n${change.detail}\n\n改前：\n${change.before}\n\n改后：\n${change.after}`)
        .join('\n\n')
    : '预检通过，没有改写。'
  const zipped = zipSync({
    '文案.md': strToU8(markdownPack(item)),
    '封面.svg': strToU8(item.coverSvg),
    '分镜.md': strToU8(story),
    '预检.md': strToU8(check),
  })
  return Buffer.from(zipped)
}

export function storyFileName(platformCode: string, slot: number): string {
  return `${platformName(platformCode)}-账号${slot}`
}
