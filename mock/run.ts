/**
 * 入口：模拟 Nuxt4 前端，产出 N（默认 100）条符合规范的埋点，并通过 SLS 开源 SDK 上报。
 *
 *   npm run mock        # 真实上报到 telescope-test / telescope-smoke-test
 *   npm run mock:dry    # DRY_RUN，仅本地生成与打印，不上报
 *
 * 架构串联：
 *   personas（访客画像）→ Telescope SDK（公参/私参/校验/批量）→ SlsTransport（@alicloud/log PutLogs）
 */
import { type TrackingEvent, type Transport, errorsOf } from '../telescope'
import { MemoryTransport } from '../telescope'
import { SlsTransport } from '../telescope'
import { DEFAULT_TARGET, loadCredentials } from '../scripts/credentials'
import { generateEvents } from './generate'

const TOTAL = Number(process.env.MOCK_EVENT_COUNT ?? 100)
const DRY_RUN = process.env.DRY_RUN === '1' || process.env.DRY_RUN === 'true'
const SEED = Number(process.env.MOCK_SEED ?? 20260608)
const BATCH = Number(process.env.MOCK_BATCH ?? 20)

async function main() {
  let delivered = 0

  let transport: Transport
  if (DRY_RUN) {
    transport = new MemoryTransport()
    console.log('🟡 DRY_RUN：仅本地生成，不上报 SLS')
  } else {
    const creds = loadCredentials()
    transport = new SlsTransport({
      ...DEFAULT_TARGET,
      credentials: creds,
      source: 'mock-nuxt-client',
      topic: 'telescope',
      onSend: (n) => {
        delivered += n
      },
    })
    console.log(
      `🟢 上报目标：project=${DEFAULT_TARGET.project} logstore=${DEFAULT_TARGET.logstore} region=${DEFAULT_TARGET.region}`,
    )
  }

  const { events } = await generateEvents({
    transport,
    total: TOTAL,
    seed: SEED,
    batchSize: BATCH,
    validate: true,
  })

  printSummary(events, DRY_RUN, delivered)
}

function printSummary(
  events: TrackingEvent[],
  dry: boolean,
  delivered: number,
) {
  const byType = new Map<string, number>()
  const byProduct = new Map<string, number>()
  const byPage = new Map<string, number>()
  let invalid = 0
  for (const e of events) {
    byType.set(e.event_type, (byType.get(e.event_type) ?? 0) + 1)
    byProduct.set(e.product, (byProduct.get(e.product) ?? 0) + 1)
    byPage.set(e.page_code, (byPage.get(e.page_code) ?? 0) + 1)
    if (errorsOf(e).length) invalid++
  }

  console.log('\n================ Mock 上报汇总 ================')
  console.log(`事件总数：${events.length}`)
  console.log(`不合规事件：${invalid}`)
  console.log(`传输层成功投递：${dry ? '(dry-run)' : delivered}`)
  console.log('\n按事件类型：')
  for (const [k, v] of [...byType].sort((a, b) => b[1] - a[1])) console.log(`  ${k.padEnd(16)} ${v}`)
  console.log('\n按产品端：')
  for (const [k, v] of [...byProduct].sort((a, b) => b[1] - a[1])) console.log(`  ${k.padEnd(16)} ${v}`)
  console.log('\n按页面（Top）：')
  for (const [k, v] of [...byPage].sort((a, b) => b[1] - a[1]).slice(0, 8))
    console.log(`  ${k.padEnd(28)} ${v}`)

  console.log('\n样例事件（第一条）：')
  console.log(JSON.stringify(events[0], null, 2))
  console.log('=============================================')
  if (!dry) {
    console.log('✅ 已通过 SLS 开源 SDK 上报完成。用 `npm run verify` 可查询确认。')
  }
}

main().catch((err) => {
  console.error('❌ Mock 运行失败：', err)
  process.exitCode = 1
})
