/**
 * 极简 Nuxt 运行时替身（shim）。
 *
 * 目的：让 app/plugins 与 app/composables 与真实 Nuxt4 的 API 契约一致
 * （defineNuxtPlugin / useNuxtApp / useRuntimeConfig / composables），
 * 同时无需安装 Nuxt 即可在 Node + Vitest 中运行本 Mock。
 *
 * 仅实现本项目用到的子集：hooks、provide/inject（$xxx）、runtimeConfig。
 */

export interface RuntimeConfig {
  public: Record<string, unknown>
  [key: string]: unknown
}

type HookFn = (...args: unknown[]) => void | Promise<void>

export interface NuxtApp {
  $config: RuntimeConfig
  provide(key: string, value: unknown): void
  hook(name: string, fn: HookFn): void
  callHook(name: string, ...args: unknown[]): Promise<void>
  // 注入的依赖以 $key 暴露
  [key: `$${string}`]: unknown
}

export type NuxtPlugin = (nuxtApp: NuxtApp) => void | { provide?: Record<string, unknown> }

let currentApp: NuxtApp | null = null

export function defineNuxtPlugin(plugin: NuxtPlugin): NuxtPlugin {
  return plugin
}

export function useNuxtApp(): NuxtApp {
  if (!currentApp) throw new Error('[nuxt-shim] Nuxt app 尚未初始化，请先 createNuxtApp()')
  return currentApp
}

export function useRuntimeConfig(): RuntimeConfig {
  return useNuxtApp().$config
}

/** 创建并启动一个 Nuxt app 实例，注册插件（模拟 Nuxt 启动流程） */
export function createNuxtApp(options: {
  runtimeConfig: RuntimeConfig
  plugins?: NuxtPlugin[]
}): NuxtApp {
  const hooks = new Map<string, HookFn[]>()
  const app: NuxtApp = {
    $config: options.runtimeConfig,
    provide(key, value) {
      ;(app as unknown as Record<string, unknown>)[`$${key}`] = value
    },
    hook(name, fn) {
      const arr = hooks.get(name) ?? []
      arr.push(fn)
      hooks.set(name, arr)
    },
    async callHook(name, ...args) {
      for (const fn of hooks.get(name) ?? []) await fn(...args)
    },
  }
  currentApp = app
  for (const plugin of options.plugins ?? []) {
    const res = plugin(app)
    if (res && res.provide) {
      for (const [k, v] of Object.entries(res.provide)) app.provide(k, v)
    }
  }
  return app
}

/** 仅供测试清理 */
export function __resetNuxtApp(): void {
  currentApp = null
}
