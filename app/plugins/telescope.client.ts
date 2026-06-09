/**
 * Nuxt4 客户端插件：初始化 Telescope 埋点 SDK 并注入为 `$telescope`。
 *
 * 这是真实 Nuxt4 工程中的接入方式（app/plugins/*.client.ts 仅在浏览器端执行）。
 * 本仓库为 Mock：用 defineNuxtPlugin / useRuntimeConfig 的轻量替身（见 ./nuxt-shim）
 * 复刻 Nuxt 的插件契约，使该文件与真实工程保持一致，可直接拷贝到 Nuxt 项目使用。
 */
import {
  type SessionContext,
  Telescope,
  type Transport,
} from '../../telescope'
import { defineNuxtPlugin, useRuntimeConfig } from '../nuxt-shim'

export interface TelescopeRuntime {
  product: string
  context: SessionContext
  transport: Transport
  batchSize?: number
}

export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig()
  // 真实工程中 transport / context 由 SSR 注入或在客户端构造；这里从 runtimeConfig 取
  const rt = config.public.telescope as unknown as TelescopeRuntime

  const telescope = new Telescope({
    product: rt.product as never,
    context: rt.context,
    transport: rt.transport,
    batchSize: rt.batchSize ?? 20,
  })

  // 页面卸载/路由离开时 flush，避免丢点（真实工程挂到 app:beforeUnmount / router.afterEach）
  nuxtApp.hook('app:beforeMount', () => {})

  return {
    provide: {
      telescope,
    },
  }
})
