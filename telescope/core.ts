import { buildCommonParams } from './common-params'
import type { SessionContext } from './context'
import { EVENT_TYPES, type EventType, type PageCode, type Product } from './enums'
import { type BuildEventInput, buildCoreEvent } from './event-builder'
import { newEventId } from './ids'
import type { Parameters, TrackingEvent, Transport, UserPathNode } from './types'
import { assertValid } from './validator'

export interface TelescopeConfig {
  /** 产品端（默认所有事件的 product） */
  product: Product
  /** 会话上下文（公参来源） */
  context: SessionContext
  /** 传输层（SLS / memory / ...） */
  transport: Transport
  /** 批量大小，达到即自动 flush。默认 20 */
  batchSize?: number
  /** 是否为每条事件生成 event_id，默认 true */
  generateEventId?: boolean
  /** 上报前是否做规范校验（不合规则抛错），默认 true */
  validate?: boolean
  /** 是否在事件中携带 user_path，默认 true */
  withUserPath?: boolean
  /** user_path 最大长度，默认 10 */
  userPathLimit?: number
}

/** 单次 track 的入参（product 默认取配置） */
export interface TrackInput extends Omit<BuildEventInput, 'product'> {
  product?: Product
}

/**
 * Telescope —— 自研埋点 SDK 核心。
 * 负责：合并公参、生成 event_id、校验规范、维护 user_path、批量入队与 flush。
 */
export class Telescope {
  private readonly cfg: Required<Omit<TelescopeConfig, 'context' | 'transport' | 'product'>> &
    Pick<TelescopeConfig, 'context' | 'transport' | 'product'>
  private queue: TrackingEvent[] = []
  private sent: TrackingEvent[] = []
  private userPath: UserPathNode[] = []
  /** 最近一次 page_show 时间戳，用于 page_leave 计算 duration */
  private lastPageShowAt: number | null = null

  constructor(config: TelescopeConfig) {
    this.cfg = {
      batchSize: 20,
      generateEventId: true,
      validate: true,
      withUserPath: true,
      userPathLimit: 10,
      ...config,
    }
  }

  get context(): SessionContext {
    return this.cfg.context
  }

  /** 通用 track：组装公参 + 事件核心字段，校验后入队 */
  track(input: TrackInput): TrackingEvent {
    const timestamp = input.timestamp ?? Date.now()
    const core = buildCoreEvent({
      ...input,
      product: input.product ?? this.cfg.product,
      timestamp,
      event_id:
        input.event_id ?? (this.cfg.generateEventId ? newEventId(timestamp) : undefined),
    })

    const common = buildCommonParams(this.cfg.context)
    const event: TrackingEvent = {
      ...common,
      ...core,
    }
    if (this.cfg.withUserPath && this.userPath.length) {
      event.user_path = [...this.userPath]
    }

    if (this.cfg.validate) assertValid(event)

    this.recordUserPath(event)
    this.queue.push(event)
    if (this.queue.length >= (this.cfg.batchSize as number)) {
      // 即发即忘；调用方也可显式 await flush()
      void this.flush()
    }
    return event
  }

  // ============ 语义化便捷方法（对齐 PRD 事件类型）============

  pageShow(page: PageCode, page_parameters?: Parameters, at = Date.now()): TrackingEvent {
    this.lastPageShowAt = at
    return this.track({
      page_code: page,
      event_type: EVENT_TYPES.page_show,
      page_parameters,
      timestamp: at,
    })
  }

  pageLeave(page: PageCode, page_parameters?: Parameters, at = Date.now()): TrackingEvent {
    // 停留时长 = 离开时间 - 最近一次曝光时间
    const duration =
      this.lastPageShowAt != null ? Math.max(0, at - this.lastPageShowAt) : undefined
    return this.track({
      page_code: page,
      event_type: EVENT_TYPES.page_leave,
      page_parameters: { ...page_parameters, ...(duration != null ? { duration } : {}) },
      timestamp: at,
    })
  }

  pageRefresh(page: PageCode, page_parameters?: Parameters, at = Date.now()): TrackingEvent {
    this.lastPageShowAt = at
    return this.track({
      page_code: page,
      event_type: EVENT_TYPES.page_refresh,
      page_parameters,
      timestamp: at,
    })
  }

  elementShow(
    page: PageCode,
    element: string,
    element_parameters?: Parameters,
    page_parameters?: Parameters,
    at = Date.now(),
  ): TrackingEvent {
    return this.track({
      page_code: page,
      element,
      event_type: EVENT_TYPES.element_show,
      element_parameters,
      page_parameters,
      timestamp: at,
    })
  }

  elementClick(
    page: PageCode,
    element: string,
    element_parameters?: Parameters,
    page_parameters?: Parameters,
    at = Date.now(),
  ): TrackingEvent {
    return this.track({
      page_code: page,
      element,
      event_type: EVENT_TYPES.element_click,
      element_parameters,
      page_parameters,
      timestamp: at,
    })
  }

  elementTask(
    page: PageCode,
    element: string,
    element_parameters?: Parameters,
    page_parameters?: Parameters,
    at = Date.now(),
  ): TrackingEvent {
    return this.track({
      page_code: page,
      element,
      event_type: EVENT_TYPES.element_task,
      element_parameters,
      page_parameters,
      timestamp: at,
    })
  }

  custom(
    page: PageCode,
    customName: string,
    opts: { element?: string; element_parameters?: Parameters; page_parameters?: Parameters } = {},
    at = Date.now(),
  ): TrackingEvent {
    return this.track({
      page_code: page,
      event_type: EVENT_TYPES.custom,
      customName,
      element: opts.element,
      element_parameters: opts.element_parameters,
      page_parameters: opts.page_parameters,
      timestamp: at,
    })
  }

  // ============ user_path 维护（以点击/任务节点入栈）============

  private recordUserPath(event: TrackingEvent): void {
    if (
      event.event_type === EVENT_TYPES.element_click ||
      event.event_type === EVENT_TYPES.element_task
    ) {
      this.userPath.push({
        page: event.page_code,
        element: event.element,
        action: event.event_type === EVENT_TYPES.element_task ? 'task' : 'click',
        timestamp: event.timestamp,
      })
      if (this.userPath.length > (this.cfg.userPathLimit as number)) this.userPath.shift()
    }
  }

  // ============ 队列与上报 ============

  /** 当前待上报队列长度 */
  get pending(): number {
    return this.queue.length
  }

  /** 已成功上报的事件（便于测试/校验） */
  get delivered(): readonly TrackingEvent[] {
    return this.sent
  }

  /** 将队列中的事件批量发送出去 */
  async flush(): Promise<void> {
    if (!this.queue.length) return
    const batch = this.queue
    this.queue = []
    try {
      await this.cfg.transport.send(batch)
      this.sent.push(...batch)
    } catch (err) {
      // 失败回灌队列，保证不丢
      this.queue.unshift(...batch)
      throw err
    }
  }
}

export type { Transport, EventType }
