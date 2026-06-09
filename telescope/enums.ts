/**
 * 枚举定义 —— 严格对齐《自研SDK上报埋点PRD · Tripo埋点规范》。
 *
 * 上报基础结构：A.B.D.事件 + 私参
 *   A = product（端）
 *   B = page_code（页面）
 *   D = element（元素/模块，页面级事件为空）
 *   事件 = event_type（页面/元素 曝光、点击等）
 */

/** A：产品端枚举 → 上报标识 */
export const PRODUCTS = {
  /** 海外版 tripo */
  ostripo: 'ostripo',
  /** 国内版 tripo */
  landtripo: 'landtripo',
  /** jujubit */
  jjb: 'jjb',
  /** hollymolly */
  hm: 'hm',
} as const
export type Product = (typeof PRODUCTS)[keyof typeof PRODUCTS]

/**
 * 事件类型枚举（event_type）。
 * 注：6.4 评审已去掉"虚拟事件 / task 概念"中的虚拟事件，元素侧统一为 click；
 * 这里保留 element_task 以覆盖"注册/登录/支付等带任务完成状态"的场景（PRD 事件类型表仍列出）。
 */
export const EVENT_TYPES = {
  /** 页面曝光：首次进入当前页面记一次 */
  page_show: 'page_show',
  /** 页面离开：离开当前页面记一次，携带 duration */
  page_leave: 'page_leave',
  /** 页面刷新：每次刷新记一次 */
  page_refresh: 'page_refresh',
  /** 元素曝光：每次曝光一次 */
  element_show: 'element_show',
  /** 元素点击：每次点击一次 */
  element_click: 'element_click',
  /** task 事件：类似点击，用于工具/注册/支付等任务完成场景 */
  element_task: 'element_task',
  /** 自定义事件：仍遵循 A.B.D.事件 + 私参 结构 */
  custom: 'custom',
} as const
export type EventType = (typeof EVENT_TYPES)[keyof typeof EVENT_TYPES]

/** 页面级事件（element 为空） */
export const PAGE_EVENT_TYPES: EventType[] = [
  EVENT_TYPES.page_show,
  EVENT_TYPES.page_leave,
  EVENT_TYPES.page_refresh,
]

/** 元素级事件（element 必填） */
export const ELEMENT_EVENT_TYPES: EventType[] = [
  EVENT_TYPES.element_show,
  EVENT_TYPES.element_click,
  EVENT_TYPES.element_task,
]

/**
 * event_type → 事件名最后一段（action 短名）。
 * 依据 PRD 上报案例：element_click 的 event 名为 `ostripo.workspace.restore_button.click`，
 * 即元素事件用短名（show/click/task），页面事件用全名（page_show/page_leave/page_refresh）。
 */
export const ACTION_SUFFIX: Record<EventType, string> = {
  [EVENT_TYPES.page_show]: 'page_show',
  [EVENT_TYPES.page_leave]: 'page_leave',
  [EVENT_TYPES.page_refresh]: 'page_refresh',
  [EVENT_TYPES.element_show]: 'show',
  [EVENT_TYPES.element_click]: 'click',
  [EVENT_TYPES.element_task]: 'task',
  [EVENT_TYPES.custom]: 'custom',
}

/** B：页面枚举（page_code）—— 来自 PRD"页面定义"表 */
export const PAGES = {
  home: 'home',
  pricing: 'pricing',
  assets: 'assets',
  workspace: 'workspace',
  workspace_generate: 'workspace_generate',
  workspace_generate_image: 'workspace_generate_image',
  workspace_segmentation: 'workspace_segmentation',
  workspace_fill_parts: 'workspace_fill_parts',
  workspace_retopology: 'workspace_retopology',
  workspace_texture: 'workspace_texture',
  workspace_texture_edit: 'workspace_texture_edit',
  workspace_texture_upscale: 'workspace_texture_upscale',
  workspace_texture_pbr: 'workspace_texture_pbr',
  workspace_rigging: 'workspace_rigging',
  gamehub: 'gamehub',
} as const
export type PageCode = (typeof PAGES)[keyof typeof PAGES]

export const ALL_PAGES: PageCode[] = Object.values(PAGES)

/** 订阅等级（公参 subscription 的常见取值） */
export const SUBSCRIPTIONS = ['free', 'basic', 'premium', 'enterprise'] as const
export type Subscription = (typeof SUBSCRIPTIONS)[number]
