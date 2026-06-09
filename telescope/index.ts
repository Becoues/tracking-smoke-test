/**
 * Telescope —— 自研前端埋点 SDK 公共入口。
 *
 * 上报结构对齐《自研SDK上报埋点PRD》：A.B.D.事件 + 私参 + 公参。
 */
export * from './enums'
export * from './types'
export * from './ids'
export * from './context'
export * from './common-params'
export * from './event-builder'
export * from './validator'
export * from './serializer'
export { Telescope, type TelescopeConfig, type TrackInput } from './core'
export { MemoryTransport } from './transports/memory'
export { SlsTransport, type SlsTransportOptions, type SlsCredentials } from './transports/sls'
