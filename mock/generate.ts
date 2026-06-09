/**
 * 可复用的事件生成编排：被 mock/run.ts（真实上报）与测试（内存传输）共用。
 */
import { Telescope, type TrackingEvent, type Transport } from '../telescope'
import { playJourney } from './journeys'
import { makePersona } from './personas'
import { createRng } from './random'

export interface GenerateOptions {
  transport: Transport
  total: number
  seed?: number
  batchSize?: number
  validate?: boolean
}

export interface GenerateResult {
  telescopes: Telescope[]
  /** flush 后全部已投递事件 */
  events: TrackingEvent[]
}

export async function generateEvents(opts: GenerateOptions): Promise<GenerateResult> {
  const rng = createRng(opts.seed ?? 20260608)
  const telescopes: Telescope[] = []
  let emitted = 0
  let sessionStart = Date.now() - opts.total * 1500

  while (emitted < opts.total) {
    const persona = makePersona(rng)
    const t = new Telescope({
      product: persona.product,
      context: persona.context,
      transport: opts.transport,
      batchSize: opts.batchSize ?? 20,
      validate: opts.validate ?? true,
    })
    telescopes.push(t)
    const res = playJourney(t, persona, rng, { startTime: sessionStart, maxEvents: opts.total - emitted })
    emitted += res.emitted
    sessionStart += rng.int(2000, 15000)
  }

  for (const t of telescopes) await t.flush()
  return { telescopes, events: telescopes.flatMap((t) => t.delivered) }
}
