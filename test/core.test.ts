import { describe, expect, it } from 'vitest'
import { MemoryTransport, PRODUCTS, type Transport, Telescope } from '../telescope'
import { makeTestContext } from './helpers'

function setup(opts: Partial<ConstructorParameters<typeof Telescope>[0]> = {}) {
  const transport = new MemoryTransport()
  const t = new Telescope({
    product: PRODUCTS.ostripo,
    context: makeTestContext({ loggedIn: true }),
    transport,
    batchSize: 1000, // 避免自动 flush 干扰断言
    ...opts,
  })
  return { t, transport }
}

describe('Telescope 核心', () => {
  it('自动注入公参 + 事件核心字段', () => {
    const { t } = setup()
    const e = t.elementClick('workspace', 'restore_button', { button_location: 'top_toolbar' })
    expect(e.event).toBe('ostripo.workspace.restore_button.click')
    expect(e.event_type).toBe('element_click')
    expect(e.product).toBe('ostripo')
    expect(e.page_code).toBe('workspace')
    expect(e.element).toBe('restore_button')
    // 公参
    expect(e.distinct_id).toBe('d_test123')
    expect(e.user_id).toBe('u_test1')
    expect(e.lib).toBe('web-js-sdk')
    expect(e.session_id).toBe('sess_test123')
    // event_id 默认生成
    expect(e.event_id).toMatch(/^evt_/)
  })

  it('page_show 不带 element', () => {
    const { t } = setup()
    const e = t.pageShow('home', { ab_group: 'b' })
    expect(e.event).toBe('ostripo.home.page_show')
    expect(e.element).toBeUndefined()
    expect(e.page_parameters).toEqual({ ab_group: 'b' })
  })

  it('page_leave 计算 duration', () => {
    const { t } = setup()
    t.pageShow('workspace', undefined, 1000)
    const leave = t.pageLeave('workspace', undefined, 4500)
    expect(leave.page_parameters?.duration).toBe(3500)
  })

  it('user_path 记录点击/任务节点', () => {
    const { t } = setup()
    t.elementClick('home', 'cta', undefined, undefined, 100)
    t.elementTask('pricing', 'pro_subscribe_button', undefined, undefined, 200)
    const e = t.pageShow('workspace', undefined, 300)
    expect(e.user_path).toHaveLength(2)
    expect(e.user_path?.[0]).toMatchObject({ page: 'home', element: 'cta', action: 'click' })
    expect(e.user_path?.[1]).toMatchObject({ page: 'pricing', action: 'task' })
  })

  it('达到 batchSize 自动 flush', async () => {
    const { t, transport } = setup({ batchSize: 3 })
    t.pageShow('home', undefined, 1)
    t.elementShow('home', 'hero_banner', undefined, undefined, 2)
    t.elementClick('home', 'cta', undefined, undefined, 3) // 第3条触发
    await Promise.resolve()
    expect(transport.events.length).toBe(3)
  })

  it('手动 flush 清空队列并记入 delivered', async () => {
    const { t, transport } = setup()
    t.pageShow('home')
    expect(t.pending).toBe(1)
    await t.flush()
    expect(t.pending).toBe(0)
    expect(transport.events.length).toBe(1)
    expect(t.delivered.length).toBe(1)
  })

  it('flush 失败时回灌队列不丢事件', async () => {
    const failing: Transport = {
      name: 'failing',
      async send() {
        throw new Error('network down')
      },
    }
    const t = new Telescope({
      product: PRODUCTS.ostripo,
      context: makeTestContext(),
      transport: failing,
      batchSize: 1000,
    })
    t.pageShow('home')
    await expect(t.flush()).rejects.toThrow('network down')
    expect(t.pending).toBe(1) // 回灌
  })

  it('validate=true 时不合规事件抛错', () => {
    const { t } = setup({ validate: true })
    expect(() => t.custom('home', '$illegal')).toThrow()
  })

  it('generateEventId=false 时 event_id 为空', () => {
    const { t } = setup({ generateEventId: false })
    const e = t.pageShow('home')
    expect(e.event_id).toBe('')
  })
})
