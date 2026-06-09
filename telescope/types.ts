import type { EventType, PageCode, Product } from './enums'

/** 私参：随事件自定义的补充参数（页面补充参数 / 元素补充参数） */
export type Parameters = Record<string, string | number | boolean | null | string[]>

/** 用户路径节点（PRD user_path，模拟示例） */
export interface UserPathNode {
  page: string
  element?: string
  action: string
  timestamp: number
}

/**
 * 公参（Common Parameters）—— 所有事件都会自动携带。
 * 字段命名与底表保持一致，参考 PRD"上报案例"的公参部分。
 * SDK 自动上报，业务无需手动添加到私参中。
 */
export interface CommonParams {
  // --- 用户标识 ---
  distinct_id: string
  user_id?: string
  email?: string
  user_name?: string
  subscription?: string

  // --- 会话信息 ---
  session_id: string
  timezone: string

  // --- 设备与浏览器信息 ---
  device_id: string
  device_type: string
  browser: string
  browser_version: string
  browser_language: string
  os: string
  raw_user_agent: string
  screen_height: number
  screen_width: number
  viewport_height: number
  viewport_width: number

  // --- 网络与位置信息 ---
  current_url: string
  host: string
  referrer: string
  referring_domain: string
  ip?: string
  geoip_city_name?: string
  geoip_country_code?: string
  geoip_country_name?: string
  geoip_latitude?: number
  geoip_longitude?: number

  // --- 会话入口信息（首次访问归因）---
  initial_current_url?: string
  initial_host?: string
  initial_referrer?: string
  initial_referring_domain?: string
  initial_search_engine?: string
  initial_gclid?: string
  initial_utm_source?: string
  initial_utm_medium?: string
  initial_utm_campaign?: string
  initial_utm_term?: string

  // --- 本次会话入口信息（当前会话起点归因）---
  session_entry_url?: string
  session_entry_host?: string
  session_entry_referrer?: string
  session_entry_referring_domain?: string
  session_entry_utm_source?: string
  session_entry_utm_medium?: string
  session_entry_utm_campaign?: string

  // --- SDK 信息 ---
  lib: string
  lib_version: string
}

/**
 * 一条标准埋点事件（上报前的结构化对象）。
 * 对应 PRD 上报案例 / silver.clean_tripo_event 底表字段。
 */
export interface TrackingEvent extends CommonParams {
  // ==================== 事件核心参数 ====================
  /** 事件唯一 ID（每条上报一个） */
  event_id: string
  /** 事件名称：product.page_code[.element].action */
  event: string
  /** 产品端 */
  product: Product
  /** 事件类型 */
  event_type: EventType

  // ==================== 页面与元素信息 ====================
  /** 页面 */
  page_code: PageCode
  /** 页面补充参数（私参） */
  page_parameters?: Parameters
  /** 元素（页面级事件为空） */
  element?: string
  /** 元素补充参数（私参） */
  element_parameters?: Parameters

  // ==================== 用户路径 ====================
  user_path?: UserPathNode[]

  // --- 时间戳（毫秒，SDK 自动添加）---
  timestamp: number
}

/** 传输层接口：把一批事件投递出去 */
export interface Transport {
  readonly name: string
  send(events: TrackingEvent[]): Promise<void>
}
