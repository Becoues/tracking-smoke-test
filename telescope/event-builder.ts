import {
  ACTION_SUFFIX,
  ELEMENT_EVENT_TYPES,
  EVENT_TYPES,
  type EventType,
  type PageCode,
  type Product,
} from './enums'
import type { Parameters, TrackingEvent, UserPathNode } from './types'

/** 是否元素级事件 */
export function isElementEvent(type: EventType): boolean {
  return ELEMENT_EVENT_TYPES.includes(type)
}

/**
 * 组装事件名：A.B[.D].事件
 * - 元素事件：`product.page.element.<action>`，如 ostripo.workspace.restore_button.click
 * - 页面事件：`product.page.<action>`，如 ostripo.home.page_show
 * - 自定义事件：`product.page[.element].<customName>`
 */
export function buildEventName(input: {
  product: Product
  page: PageCode
  type: EventType
  element?: string
  customName?: string
}): string {
  const { product, page, type, element, customName } = input
  const action = type === EVENT_TYPES.custom ? requireCustomName(customName) : ACTION_SUFFIX[type]
  const segs: string[] = [product, page]
  if (isElementEvent(type) || (type === EVENT_TYPES.custom && element)) {
    if (!element) throw new Error(`event_type "${type}" 需要 element`)
    segs.push(element)
  }
  segs.push(action)
  return segs.join('.')
}

function requireCustomName(name?: string): string {
  if (!name) throw new Error('custom 事件必须提供 customName')
  if (name.startsWith('$')) throw new Error('自定义事件英文名不得以 $ 开头')
  return name
}

export interface BuildEventInput {
  product: Product
  page_code: PageCode
  event_type: EventType
  element?: string
  /** custom 事件的英文名（作为事件名最后一段） */
  customName?: string
  page_parameters?: Parameters
  element_parameters?: Parameters
  user_path?: UserPathNode[]
  event_id?: string
  timestamp?: number
}

/**
 * 由"事件特有信息"构建事件核心字段（不含公参）。公参在 core 内与之合并。
 */
export function buildCoreEvent(
  input: BuildEventInput,
): Omit<TrackingEvent, keyof import('./types').CommonParams> {
  const timestamp = input.timestamp ?? Date.now()
  const event = buildEventName({
    product: input.product,
    page: input.page_code,
    type: input.event_type,
    element: input.element,
    customName: input.customName,
  })

  const core: Omit<TrackingEvent, keyof import('./types').CommonParams> = {
    event_id: input.event_id ?? '',
    event,
    product: input.product,
    event_type: input.event_type,
    page_code: input.page_code,
    timestamp,
  }
  if (input.page_parameters) core.page_parameters = input.page_parameters
  if (isElementEvent(input.event_type) || input.element) core.element = input.element
  if (input.element_parameters) core.element_parameters = input.element_parameters
  if (input.user_path) core.user_path = input.user_path
  return core
}
