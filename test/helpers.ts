import { SessionContext } from '../telescope'

/** 构造一个可复用的测试会话上下文 */
export function makeTestContext(over: Partial<{ loggedIn: boolean }> = {}): SessionContext {
  return new SessionContext({
    session_id: 'sess_test123',
    device: {
      device_id: 'dev_test123',
      device_type: 'desktop',
      browser: 'Chrome',
      browser_version: '120.0.0.0',
      browser_language: 'zh-CN',
      os: 'macOS 14.1',
      raw_user_agent: 'Mozilla/5.0 test',
      screen_width: 1920,
      screen_height: 1080,
      timezone: 'Asia/Shanghai',
    },
    user: over.loggedIn
      ? {
          distinct_id: 'd_test123',
          user_id: 'u_test1',
          email: 'tester@example.com',
          user_name: 'tester',
          subscription: 'premium',
        }
      : { distinct_id: 'd_test123', subscription: 'free' },
    geo: { ip: '203.0.113.1', geoip_country_code: 'CN' },
    attribution: { initial_utm_source: 'google' },
    page: {
      current_url: 'https://app.ostripo.com/',
      host: 'app.ostripo.com',
      referrer: '',
      referring_domain: '',
      viewport_width: 1920,
      viewport_height: 940,
    },
  })
}
