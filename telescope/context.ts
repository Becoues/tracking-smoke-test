/**
 * 运行上下文 —— 公参的数据来源。
 *
 * 真实 Nuxt 前端中，这些信息来自 window/navigator/screen/location 以及登录态、
 * 后端下发的 geoip / 归因参数。Mock 环境里由 mock/browser-env 注入。
 */

export interface DeviceProfile {
  device_id: string
  device_type: string // desktop / mobile / tablet
  browser: string
  browser_version: string
  browser_language: string
  os: string
  raw_user_agent: string
  screen_width: number
  screen_height: number
  timezone: string
}

export interface UserProfile {
  distinct_id: string
  user_id?: string
  email?: string
  user_name?: string
  subscription?: string
}

export interface GeoProfile {
  ip?: string
  geoip_city_name?: string
  geoip_country_code?: string
  geoip_country_name?: string
  geoip_latitude?: number
  geoip_longitude?: number
}

/** 归因参数（首次访问 + 本次会话入口）。直接上报 URL，不在端上解析 UTM。 */
export interface AttributionProfile {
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

  session_entry_url?: string
  session_entry_host?: string
  session_entry_referrer?: string
  session_entry_referring_domain?: string
  session_entry_utm_source?: string
  session_entry_utm_medium?: string
  session_entry_utm_campaign?: string
}

/** 当前页面态（随路由变化） */
export interface PageState {
  current_url: string
  host: string
  referrer: string
  referring_domain: string
  viewport_width: number
  viewport_height: number
}

/**
 * 会话上下文：一个 session 内稳定的设备/用户/归因/地理信息 + 随路由变化的页面态。
 */
export class SessionContext {
  session_id: string
  device: DeviceProfile
  user: UserProfile
  geo: GeoProfile
  attribution: AttributionProfile
  page: PageState

  constructor(init: {
    session_id: string
    device: DeviceProfile
    user: UserProfile
    geo?: GeoProfile
    attribution?: AttributionProfile
    page: PageState
  }) {
    this.session_id = init.session_id
    this.device = init.device
    this.user = init.user
    this.geo = init.geo ?? {}
    this.attribution = init.attribution ?? {}
    this.page = init.page
  }

  /** 路由跳转：更新当前页面态（referrer 自动取上一个 url） */
  navigate(next: Partial<PageState> & { current_url: string }): void {
    const prevUrl = this.page.current_url
    this.page = {
      ...this.page,
      ...next,
      referrer: next.referrer ?? prevUrl,
      referring_domain: next.referring_domain ?? this.page.host,
    }
  }

  /** 登录：补全用户标识 */
  identify(user: Partial<UserProfile>): void {
    this.user = { ...this.user, ...user }
  }
}
