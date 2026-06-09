/**
 * Nuxt4 组合式函数：业务页面/组件通过 useTracking() 获取语义化埋点方法。
 *
 * 真实工程中：
 *   const { trackPageShow, trackClick } = useTracking()
 *   onMounted(() => trackPageShow('workspace', { workspace_mode: 'edit' }))
 */
import type { Parameters, PageCode, Telescope } from '../../telescope'
import { useNuxtApp } from '../nuxt-shim'

export function useTelescope(): Telescope {
  const nuxtApp = useNuxtApp()
  const t = nuxtApp.$telescope as Telescope | undefined
  if (!t) throw new Error('[useTelescope] $telescope 未注入，请确认 telescope.client 插件已加载')
  return t
}

export function useTracking() {
  const t = useTelescope()
  return {
    /** 页面曝光 */
    trackPageShow: (page: PageCode, params?: Parameters) => t.pageShow(page, params),
    /** 页面离开（自动计算停留时长 duration） */
    trackPageLeave: (page: PageCode, params?: Parameters) => t.pageLeave(page, params),
    /** 页面刷新 */
    trackPageRefresh: (page: PageCode, params?: Parameters) => t.pageRefresh(page, params),
    /** 元素曝光 */
    trackElementShow: (page: PageCode, element: string, params?: Parameters) =>
      t.elementShow(page, element, params),
    /** 元素点击 */
    trackClick: (page: PageCode, element: string, params?: Parameters) =>
      t.elementClick(page, element, params),
    /** task 事件（注册/支付/工具节点等带任务完成态的场景） */
    trackTask: (page: PageCode, element: string, params?: Parameters) =>
      t.elementTask(page, element, params),
    /** 自定义事件 */
    trackCustom: (
      page: PageCode,
      name: string,
      opts?: { element?: string; element_parameters?: Parameters; page_parameters?: Parameters },
    ) => t.custom(page, name, opts),
    /** 手动 flush（路由切换/页面卸载时调用） */
    flush: () => t.flush(),
    /** 直接拿到底层实例 */
    $telescope: t,
  }
}
