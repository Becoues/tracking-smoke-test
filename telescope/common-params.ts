import type { SessionContext } from './context'
import type { CommonParams } from './types'

export const LIB_NAME = 'web-js-sdk'
export const LIB_VERSION = '1.0.0'

/**
 * 由会话上下文组装公参。公参由 SDK 自动上报，业务无需手动添加（PRD 设计准则）。
 */
export function buildCommonParams(ctx: SessionContext): CommonParams {
  const { device, user, geo, attribution, page } = ctx
  return {
    // 用户标识
    distinct_id: user.distinct_id,
    user_id: user.user_id,
    email: user.email,
    user_name: user.user_name,
    subscription: user.subscription,

    // 会话
    session_id: ctx.session_id,
    timezone: device.timezone,

    // 设备与浏览器
    device_id: device.device_id,
    device_type: device.device_type,
    browser: device.browser,
    browser_version: device.browser_version,
    browser_language: device.browser_language,
    os: device.os,
    raw_user_agent: device.raw_user_agent,
    screen_height: device.screen_height,
    screen_width: device.screen_width,
    viewport_height: page.viewport_height,
    viewport_width: page.viewport_width,

    // 网络与位置
    current_url: page.current_url,
    host: page.host,
    referrer: page.referrer,
    referring_domain: page.referring_domain,
    ...geo,

    // 归因
    ...attribution,

    // SDK
    lib: LIB_NAME,
    lib_version: LIB_VERSION,
  }
}
