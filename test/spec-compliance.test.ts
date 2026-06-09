import { beforeAll, describe, expect, it } from 'vitest'
import {
  ALL_PAGES,
  ELEMENT_EVENT_TYPES,
  EVENT_TYPES,
  MemoryTransport,
  PAGE_EVENT_TYPES,
  PRODUCTS,
  type TrackingEvent,
  errorsOf,
} from '../telescope'
import { generateEvents } from '../mock/generate'

describe('集成：Mock 生成 100 条埋点并校验规范', () => {
  let events: TrackingEvent[]
  let transport: MemoryTransport

  beforeAll(async () => {
    transport = new MemoryTransport()
    const res = await generateEvents({ transport, total: 100, seed: 20260608 })
    events = res.events
  })

  it('恰好生成并投递 100 条', () => {
    expect(events).toHaveLength(100)
    expect(transport.events).toHaveLength(100)
  })

  it('全部事件通过规范校验（0 error）', () => {
    const bad = events.filter((e) => errorsOf(e).length > 0)
    expect(bad).toHaveLength(0)
  })

  it('每条都具备完整公参', () => {
    for (const e of events) {
      expect(e.distinct_id).toBeTruthy()
      expect(e.session_id).toBeTruthy()
      expect(e.device_id).toBeTruthy()
      expect(e.lib).toBe('web-js-sdk')
      expect(e.timestamp).toBeGreaterThan(0)
      expect(e.event_id).toMatch(/^evt_/)
    }
  })

  it('事件名结构 = product.page[.element].action 且首段为合法 product', () => {
    const products = Object.values(PRODUCTS)
    for (const e of events) {
      const segs = e.event.split('.')
      expect(products).toContain(segs[0])
      expect(segs[0]).toBe(e.product)
      expect(segs[1]).toBe(e.page_code)
      // 元素事件 4 段，页面事件 3 段
      if (ELEMENT_EVENT_TYPES.includes(e.event_type)) {
        expect(segs).toHaveLength(4)
        expect(segs[2]).toBe(e.element)
      } else if (PAGE_EVENT_TYPES.includes(e.event_type)) {
        expect(segs).toHaveLength(3)
        expect(e.element).toBeUndefined()
      }
    }
  })

  it('page_code 均在 PRD 页面枚举内', () => {
    for (const e of events) {
      expect(ALL_PAGES).toContain(e.page_code)
    }
  })

  it('page_leave 事件携带 duration 私参且非负', () => {
    const leaves = events.filter((e) => e.event_type === EVENT_TYPES.page_leave)
    expect(leaves.length).toBeGreaterThan(0)
    for (const e of leaves) {
      const d = e.page_parameters?.duration
      expect(typeof d).toBe('number')
      expect(d as number).toBeGreaterThanOrEqual(0)
    }
  })

  it('私参 key 全部为小写下划线命名', () => {
    const snake = /^[a-z][a-z0-9_]*$/
    for (const e of events) {
      for (const params of [e.page_parameters, e.element_parameters]) {
        if (!params) continue
        for (const k of Object.keys(params)) expect(snake.test(k)).toBe(true)
      }
    }
  })

  it('涵盖页面曝光/离开与元素点击/曝光/任务多种事件类型', () => {
    const types = new Set(events.map((e) => e.event_type))
    expect(types.has(EVENT_TYPES.page_show)).toBe(true)
    expect(types.has(EVENT_TYPES.page_leave)).toBe(true)
    expect(types.has(EVENT_TYPES.element_click)).toBe(true)
    expect(types.has(EVENT_TYPES.element_show)).toBe(true)
  })

  it('确定性：相同 seed 产出相同事件名序列', async () => {
    const t2 = new MemoryTransport()
    const res2 = await generateEvents({ transport: t2, total: 100, seed: 20260608 })
    expect(res2.events.map((e) => e.event)).toEqual(events.map((e) => e.event))
  })
})
