import type { TrackingEvent, Transport } from '../types'

/**
 * 内存传输：不真正上报，仅收集事件。用于单测、DRY_RUN 与本地调试。
 */
export class MemoryTransport implements Transport {
  readonly name = 'memory'
  readonly batches: TrackingEvent[][] = []
  readonly events: TrackingEvent[] = []

  async send(events: TrackingEvent[]): Promise<void> {
    this.batches.push(events)
    this.events.push(...events)
  }

  clear(): void {
    this.batches.length = 0
    this.events.length = 0
  }
}
