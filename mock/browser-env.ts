/**
 * 模拟前端浏览器环境：生成设备/浏览器/屏幕/地理/归因等画像。
 * 真实前端中这些来自 navigator/screen/location 及后端下发，这里在 Node 中合成。
 */
import type { AttributionProfile, DeviceProfile, GeoProfile } from '../telescope'
import { newDeviceId } from '../telescope'
import type { Rng } from './random'

const BROWSERS: [string, string][] = [
  ['Chrome', '118.0.5993.88'],
  ['Chrome', '120.0.6099.110'],
  ['Safari', '17.1'],
  ['Firefox', '119.0'],
  ['Edge', '118.0.2088.61'],
]
const OSES = ['Windows 10', 'Windows 11', 'macOS 14.1', 'Ubuntu 22.04']
const MOBILE_OSES = ['iOS 17.1', 'Android 14']
const LANGS = ['zh-CN', 'en-US', 'ja-JP', 'zh-TW']
const TIMEZONES = ['Asia/Shanghai', 'America/Los_Angeles', 'Europe/London', 'Asia/Tokyo']
const DESKTOP_RES: [number, number][] = [
  [1920, 1080],
  [2560, 1440],
  [1440, 900],
  [1366, 768],
]
const MOBILE_RES: [number, number][] = [
  [390, 844],
  [414, 896],
  [360, 800],
]

const GEOS: GeoProfile[] = [
  {
    ip: '203.0.113.1',
    geoip_city_name: '杭州',
    geoip_country_code: 'CN',
    geoip_country_name: '中国',
    geoip_latitude: 30.2741,
    geoip_longitude: 120.1551,
  },
  {
    ip: '198.51.100.23',
    geoip_city_name: 'San Francisco',
    geoip_country_code: 'US',
    geoip_country_name: 'United States',
    geoip_latitude: 37.7749,
    geoip_longitude: -122.4194,
  },
  {
    ip: '192.0.2.44',
    geoip_city_name: 'Tokyo',
    geoip_country_code: 'JP',
    geoip_country_name: 'Japan',
    geoip_latitude: 35.6762,
    geoip_longitude: 139.6503,
  },
  {
    ip: '203.0.113.77',
    geoip_city_name: 'Singapore',
    geoip_country_code: 'SG',
    geoip_country_name: 'Singapore',
    geoip_latitude: 1.3521,
    geoip_longitude: 103.8198,
  },
]

const UTM_SOURCES: [string, string][] = [
  ['google', 'cpc'],
  ['newsletter', 'email'],
  ['twitter', 'social'],
  ['producthunt', 'referral'],
  ['direct', 'none'],
]

function ua(browser: string, version: string, os: string): string {
  return `Mozilla/5.0 (${os}) AppleWebKit/537.36 (KHTML, like Gecko) ${browser}/${version} Safari/537.36`
}

export function makeDevice(rng: Rng): DeviceProfile {
  const isMobile = rng.bool(0.35)
  const [browser, version] = rng.pick(BROWSERS)
  const os = isMobile ? rng.pick(MOBILE_OSES) : rng.pick(OSES)
  const [w, h] = isMobile ? rng.pick(MOBILE_RES) : rng.pick(DESKTOP_RES)
  return {
    device_id: newDeviceId(rng.next),
    device_type: isMobile ? 'mobile' : 'desktop',
    browser,
    browser_version: version,
    browser_language: rng.pick(LANGS),
    os,
    raw_user_agent: ua(browser, version, os),
    screen_width: w,
    screen_height: h,
    timezone: rng.pick(TIMEZONES),
  }
}

export function makeGeo(rng: Rng): GeoProfile {
  return { ...rng.pick(GEOS) }
}

export function makeAttribution(rng: Rng, host: string): AttributionProfile {
  const [src, medium] = rng.pick(UTM_SOURCES)
  const entryUrl = `https://${host}/?utm_source=${src}&utm_medium=${medium}`
  return {
    initial_current_url: `https://${host}/signup?utm_source=${src}`,
    initial_host: host,
    initial_referrer: src === 'google' ? 'https://www.google.com/' : `https://${src}.com/`,
    initial_referring_domain: src === 'direct' ? '' : `${src}.com`,
    initial_search_engine: src === 'google' ? 'google' : undefined,
    initial_utm_source: src,
    initial_utm_medium: medium,
    initial_utm_campaign: '2026_q2_brand',
    session_entry_url: entryUrl,
    session_entry_host: host,
    session_entry_referrer: `https://${src}.com/`,
    session_entry_referring_domain: src === 'direct' ? '' : `${src}.com`,
    session_entry_utm_source: src,
    session_entry_utm_medium: medium,
  }
}

/** 视口（略小于屏幕） */
export function makeViewport(device: DeviceProfile, rng: Rng): { width: number; height: number } {
  if (device.device_type === 'mobile') {
    return { width: device.screen_width, height: device.screen_height - rng.int(80, 140) }
  }
  return { width: device.screen_width, height: device.screen_height - rng.int(100, 160) }
}
