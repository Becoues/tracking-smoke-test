import { describe, expect, it } from 'vitest'
import { type TrackingEvent, errorsOf, isSnakeCase, validateEvent } from '../telescope'

function base(): TrackingEvent {
  return {
    event_id: 'evt_1',
    event: 'ostripo.workspace.restore_button.click',
    product: 'ostripo',
    event_type: 'element_click',
    page_code: 'workspace',
    element: 'restore_button',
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

describe('validator —— 规范校验', () => {
  it('合规事件无 error', () => {
    expect(errorsOf(base())).toHaveLength(0)
  })

  it('未知产品端报错', () => {
    const e = { ...base(), product: 'unknown' as never }
    expect(errorsOf(e).some((i) => i.field === 'product')).toBe(true)
  })

  it('页面级事件携带 element 报错', () => {
    const e: TrackingEvent = { ...base(), event_type: 'page_show', event: 'ostripo.workspace.page_show', element: 'x' }
    expect(errorsOf(e).some((i) => i.field === 'element')).toBe(true)
  })

  it('元素级事件缺失 element 报错', () => {
    const e: TrackingEvent = { ...base(), element: undefined }
    expect(errorsOf(e).some((i) => i.field === 'element')).toBe(true)
  })

  it('事件名首段非 product 报错', () => {
    const e = { ...base(), event: 'wrong.workspace.restore_button.click' }
    expect(errorsOf(e).some((i) => i.field === 'event')).toBe(true)
  })

  it('私参非小写下划线命名报错', () => {
    const e: TrackingEvent = { ...base(), element_parameters: { buttonLocation: 'top' } }
    expect(errorsOf(e).some((i) => i.field.includes('buttonLocation'))).toBe(true)
  })

  it('私参为数组给出 warn', () => {
    const e: TrackingEvent = { ...base(), element_parameters: { coupon_ids: ['a', 'b'] } }
    const warns = validateEvent(e).filter((i) => i.level === 'warn')
    expect(warns.some((i) => i.field.includes('coupon_ids'))).toBe(true)
  })

  it('未知页面给出 warn 而非 error（其他页面）', () => {
    const e = { ...base(), page_code: 'some_other_page' as never }
    const issues = validateEvent(e)
    expect(issues.some((i) => i.level === 'warn' && i.field === 'page_code')).toBe(true)
    expect(issues.some((i) => i.level === 'error' && i.field === 'page_code')).toBe(false)
  })

  it('isSnakeCase', () => {
    expect(isSnakeCase('content_id')).toBe(true)
    expect(isSnakeCase('contentID')).toBe(false)
    expect(isSnakeCase('Content_Id')).toBe(false)
  })
})
