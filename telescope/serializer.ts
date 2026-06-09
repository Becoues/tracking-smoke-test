import type { TrackingEvent } from './types'

/**
 * 把结构化事件拍平为 SLS 一条日志的 contents（全部为字符串 KV）。
 *
 * 规则：
 * - 标量（string/number/boolean）→ 直接转字符串
 * - 嵌套对象/数组（page_parameters / element_parameters / user_path）→ JSON 字符串
 *   （对齐底表"page_parameters / element_parameters 通过 json 函数解析"）
 * - undefined / null 字段省略，避免上报空值
 */
const JSON_FIELDS = new Set(['page_parameters', 'element_parameters', 'user_path'])

export function toLogContents(event: TrackingEvent): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(event)) {
    if (value === undefined || value === null) continue
    if (JSON_FIELDS.has(key) || typeof value === 'object') {
      out[key] = JSON.stringify(value)
    } else {
      out[key] = String(value)
    }
  }
  return out
}

/** SLS PutLogs 单条 log 结构（@alicloud/log 的 postLogStoreLogs 入参格式） */
export interface SlsLogItem {
  timestamp: number // 秒级
  content: Record<string, string>
}

/** 事件 → @alicloud/log 的 log item（time 用秒级，取事件毫秒时间戳） */
export function toSlsLogItem(event: TrackingEvent): SlsLogItem {
  return {
    timestamp: Math.floor(event.timestamp / 1000),
    content: toLogContents(event),
  }
}
