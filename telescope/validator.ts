import {
  ALL_PAGES,
  ELEMENT_EVENT_TYPES,
  EVENT_TYPES,
  PAGE_EVENT_TYPES,
  PRODUCTS,
  type EventType,
} from './enums'
import type { TrackingEvent } from './types'

/**
 * 命名规范校验（PRD"设计准则"）：
 * - 分隔符统一用下划线，避免 - 和 _ 混用
 * - 参数命名统一小写下划线（content_id，而非 contentID）
 * - 自定义事件英文名不得以 $ 开头
 */
const SNAKE = /^[a-z][a-z0-9_]*$/

export interface ValidationIssue {
  level: 'error' | 'warn'
  field: string
  message: string
}

/** 校验单个 key 是否为小写下划线风格 */
export function isSnakeCase(key: string): boolean {
  return SNAKE.test(key)
}

/** 校验一条事件是否符合规范，返回问题列表（error 表示不合规） */
export function validateEvent(e: TrackingEvent): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const err = (field: string, message: string) =>
    issues.push({ level: 'error', field, message })
  const warn = (field: string, message: string) => issues.push({ level: 'warn', field, message })

  // product
  if (!Object.values(PRODUCTS).includes(e.product)) {
    err('product', `未知产品端: ${e.product}`)
  }

  // event_type
  if (!Object.values(EVENT_TYPES).includes(e.event_type)) {
    err('event_type', `未知事件类型: ${e.event_type}`)
  }

  // page_code（其他页面允许，但给出 warn）
  if (!ALL_PAGES.includes(e.page_code as (typeof ALL_PAGES)[number])) {
    warn('page_code', `页面 ${e.page_code} 不在 PRD 页面枚举内（"其他页面"）`)
  }

  // 页面/元素事件与 element 的匹配关系
  const isPageEvt = PAGE_EVENT_TYPES.includes(e.event_type)
  const isElemEvt = ELEMENT_EVENT_TYPES.includes(e.event_type)
  if (isPageEvt && e.element) {
    err('element', `页面级事件(${e.event_type})的 element 必须为空，实际: ${e.element}`)
  }
  if (isElemEvt && !e.element) {
    err('element', `元素级事件(${e.event_type})必须携带 element`)
  }

  // 事件名结构 A.B[.D].action
  if (!e.event || !e.event.includes('.')) {
    err('event', `事件名非法: ${e.event}`)
  } else {
    const segs = e.event.split('.')
    if (segs[0] !== e.product) err('event', `事件名首段应为 product(${e.product}): ${e.event}`)
    if (segs[1] !== e.page_code)
      err('event', `事件名第二段应为 page_code(${e.page_code}): ${e.event}`)
    if (e.event.startsWith('$') || segs.some((s) => s.startsWith('$')))
      err('event', '事件名不得以 $ 开头')
  }

  // event_id
  if (!e.event_id) warn('event_id', 'event_id 为空')

  // 私参 key 命名
  for (const [scope, params] of [
    ['page_parameters', e.page_parameters],
    ['element_parameters', e.element_parameters],
  ] as const) {
    if (!params) continue
    for (const key of Object.keys(params)) {
      if (!isSnakeCase(key)) err(`${scope}.${key}`, `参数命名须为小写下划线: ${key}`)
      if (Array.isArray(params[key]))
        warn(`${scope}.${key}`, '尽量减少私参为数组格式的参数上报')
    }
  }

  // 必备公参
  if (!e.distinct_id) err('distinct_id', 'distinct_id 缺失')
  if (!e.session_id) err('session_id', 'session_id 缺失')
  if (!e.timestamp) err('timestamp', 'timestamp 缺失')

  return issues
}

/** 仅返回 error 级问题 */
export function errorsOf(e: TrackingEvent): ValidationIssue[] {
  return validateEvent(e).filter((i) => i.level === 'error')
}

export function assertValid(e: TrackingEvent): void {
  const errs = errorsOf(e)
  if (errs.length) {
    throw new Error(
      `埋点事件不合规 [${e.event}]:\n` + errs.map((i) => `  - ${i.field}: ${i.message}`).join('\n'),
    )
  }
}

export type { EventType }
