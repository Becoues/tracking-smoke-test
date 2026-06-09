import { describe, expect, it } from 'vitest'
import { type TrackingEvent, toLogContents, toSlsLogItem } from '../telescope'

function sampleEvent(): TrackingEvent {
  return {
    event_id: 'evt_1',
    event: 'ostripo.workspace.restore_button.click',
    product: 'ostripo',
    event_type: 'element_click',
    page_code: 'workspace',
    page_parameters: { workspace_mode: 'edit', unsaved_changes: true },
    element: 'restore_button',
    element_parameters: { button_location: 'top_toolbar' },
    user_path: [{ page: 'home', element: 'cta', action: 'click', timestamp: 1 }],
    distinct_id: 'd_1',
    session_id: 'sess_1',
    timezone: 'Asia/Shanghai',
    device_id: 'dev_1',
    device_type: 'desktop',
    browser: 'Chrome',
    browser_version: '120',
    browser_language: 'zh-CN',
    os: 'macOS',
    raw_user_agent: 'ua',
    screen_height: 1080,
    screen_width: 1920,
    viewport_height: 940,
    viewport_width: 1920,
    current_url: 'https://app.ostripo.com/workspace',
    host: 'app.ostripo.com',
    referrer: '',
    referring_domain: '',
    lib: 'web-js-sdk',
    lib_version: '1.0.0',
    timestamp: 1698397200000,
  }
}

describe('serializer —— 拍平为 SLS contents', () => {
  it('所有值均为字符串', () => {
    const c = toLogContents(sampleEvent())
    for (const v of Object.values(c)) expect(typeof v).toBe('string')
  })

  it('嵌套对象/数组序列化为 JSON 字符串', () => {
    const c = toLogContents(sampleEvent())
    expect(JSON.parse(c.page_parameters)).toEqual({ workspace_mode: 'edit', unsaved_changes: true })
    expect(JSON.parse(c.element_parameters)).toEqual({ button_location: 'top_toolbar' })
    expect(Array.isArray(JSON.parse(c.user_path))).toBe(true)
  })

  it('标量转字符串，数字与布尔正确', () => {
    const c = toLogContents(sampleEvent())
    expect(c.screen_width).toBe('1920')
    expect(c.timestamp).toBe('1698397200000')
  })

  it('undefined/null 字段被省略', () => {
    const e = sampleEvent()
    delete (e as unknown as Record<string, unknown>).element_parameters
    const c = toLogContents(e)
    expect('element_parameters' in c).toBe(false)
  })

  it('toSlsLogItem 使用秒级时间戳', () => {
    const item = toSlsLogItem(sampleEvent())
    expect(item.timestamp).toBe(Math.floor(1698397200000 / 1000))
    expect(item.content.event).toBe('ostripo.workspace.restore_button.click')
  })
})
