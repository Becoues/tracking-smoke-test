import { afterEach, describe, expect, it, vi } from 'vitest'

// 拦截 @alicloud/log，避免真实网络请求；记录 postLogStoreLogs 的入参
const postSpy = vi.fn().mockResolvedValue('')
vi.mock('@alicloud/log', () => {
  return {
    default: class MockALYLog {
      constructor(public cfg: unknown) {}
      postLogStoreLogs = postSpy
    },
  }
})

import { type TrackingEvent } from '../telescope'
import { SlsTransport } from '../telescope'

function evt(over: Partial<TrackingEvent> = {}): TrackingEvent {
  return {
    event_id: 'evt_1',
    event: 'ostripo.home.page_show',
    product: 'ostripo',
    event_type: 'page_show',
    page_code: 'home',
    page_parameters: { ab_group: 'b' },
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
    current_url: 'https://app.ostripo.com/',
    host: 'app.ostripo.com',
    referrer: '',
    referring_domain: '',
    lib: 'web-js-sdk',
    lib_version: '1.0.0',
    timestamp: 1698397200000,
    ...over,
  }
}

function makeTransport(onSend?: (n: number) => void) {
  return new SlsTransport({
    endpoint: 'cn-beijing.log.aliyuncs.com',
    region: 'cn-beijing',
    project: 'telescope-test',
    logstore: 'telescope-smoke-test',
    credentials: { accessKeyId: 'ak', accessKeySecret: 'sk' },
    onSend,
  })
}

describe('SlsTransport（@alicloud/log 已 mock）', () => {
  afterEach(() => postSpy.mockClear())

  it('按 project/logstore 调用 postLogStoreLogs', async () => {
    const t = makeTransport()
    await t.send([evt()])
    expect(postSpy).toHaveBeenCalledTimes(1)
    const [project, logstore, data] = postSpy.mock.calls[0]
    expect(project).toBe('telescope-test')
    expect(logstore).toBe('telescope-smoke-test')
    expect(data.topic).toBe('telescope')
    expect(data.source).toBe('mock-nuxt-client')
  })

  it('事件被拍平为字符串 content，嵌套字段为 JSON', async () => {
    const t = makeTransport()
    await t.send([evt()])
    const data = postSpy.mock.calls[0][2]
    expect(data.logs).toHaveLength(1)
    const log = data.logs[0]
    expect(log.timestamp).toBe(Math.floor(1698397200000 / 1000))
    expect(log.content.event).toBe('ostripo.home.page_show')
    expect(JSON.parse(log.content.page_parameters)).toEqual({ ab_group: 'b' })
  })

  it('批量发送多条 + onSend 回调计数', async () => {
    const counts: number[] = []
    const t = makeTransport((n) => counts.push(n))
    await t.send([evt(), evt({ event_id: 'evt_2' }), evt({ event_id: 'evt_3' })])
    expect(postSpy.mock.calls[0][2].logs).toHaveLength(3)
    expect(counts).toEqual([3])
  })

  it('空数组不调用 SDK', async () => {
    const t = makeTransport()
    await t.send([])
    expect(postSpy).not.toHaveBeenCalled()
  })
})
