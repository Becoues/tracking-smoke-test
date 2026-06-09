import { describe, expect, it } from 'vitest'
import { EVENT_TYPES, PAGES, PRODUCTS, buildEventName, isElementEvent } from '../telescope'

describe('buildEventName —— A.B[.D].事件 结构', () => {
  it('元素点击：product.page.element.click（对齐 PRD 上报案例）', () => {
    const name = buildEventName({
      product: PRODUCTS.ostripo,
      page: PAGES.workspace,
      type: EVENT_TYPES.element_click,
      element: 'restore_button',
    })
    expect(name).toBe('ostripo.workspace.restore_button.click')
  })

  it('元素曝光使用 show 短名', () => {
    expect(
      buildEventName({
        product: PRODUCTS.ostripo,
        page: PAGES.home,
        type: EVENT_TYPES.element_show,
        element: 'hero_banner',
      }),
    ).toBe('ostripo.home.hero_banner.show')
  })

  it('元素 task 使用 task 短名', () => {
    expect(
      buildEventName({
        product: PRODUCTS.landtripo,
        page: PAGES.pricing,
        type: EVENT_TYPES.element_task,
        element: 'pro_subscribe_button',
      }),
    ).toBe('landtripo.pricing.pro_subscribe_button.task')
  })

  it('页面事件不含 element 段，使用全名', () => {
    expect(
      buildEventName({ product: PRODUCTS.ostripo, page: PAGES.home, type: EVENT_TYPES.page_show }),
    ).toBe('ostripo.home.page_show')
    expect(
      buildEventName({ product: PRODUCTS.ostripo, page: PAGES.home, type: EVENT_TYPES.page_leave }),
    ).toBe('ostripo.home.page_leave')
  })

  it('元素事件缺少 element 抛错', () => {
    expect(() =>
      buildEventName({ product: PRODUCTS.ostripo, page: PAGES.home, type: EVENT_TYPES.element_click }),
    ).toThrow()
  })

  it('自定义事件名不得以 $ 开头', () => {
    expect(() =>
      buildEventName({
        product: PRODUCTS.ostripo,
        page: PAGES.home,
        type: EVENT_TYPES.custom,
        customName: '$bad',
      }),
    ).toThrow(/\$/)
  })

  it('isElementEvent 正确区分页面/元素事件', () => {
    expect(isElementEvent(EVENT_TYPES.element_click)).toBe(true)
    expect(isElementEvent(EVENT_TYPES.page_show)).toBe(false)
  })
})
