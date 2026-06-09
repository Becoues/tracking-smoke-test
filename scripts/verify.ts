/**
 * 查询 SLS 确认埋点已写入。
 *
 *   npm run verify              # 查询最近 15 分钟
 *   VERIFY_MINUTES=60 npm run verify
 *
 * 依赖索引（先 `npm run setup`，并等待约 1 分钟索引生效）。
 */
import ALYLog from '@alicloud/log'
import { DEFAULT_TARGET, loadCredentials } from './credentials'

interface SlsLogRow {
  [key: string]: string
}

async function main() {
  const { project, logstore, endpoint, region } = DEFAULT_TARGET
  const client = new ALYLog({ ...loadCredentials(), endpoint, region })

  const minutes = Number(process.env.VERIFY_MINUTES ?? 15)
  const to = new Date()
  const from = new Date(to.getTime() - minutes * 60 * 1000)
  const query = process.env.VERIFY_QUERY ?? 'source: mock-nuxt-client'

  console.log(
    `查询 project=${project} logstore=${logstore} 最近 ${minutes} 分钟，query="${query}"`,
  )

  const rows = (await client.getLogs(project, logstore, from, to, {
    query,
    line: 500,
    reverse: true,
  })) as SlsLogRow[]

  const list = Array.isArray(rows) ? rows : []
  console.log(`\n命中日志条数：${list.length}`)

  if (!list.length) {
    console.log(
      'ℹ️ 暂未查询到数据。可能原因：索引尚未生效（等 1 分钟）、时间窗口太短、或尚未上报。',
    )
    return
  }

  const byType = new Map<string, number>()
  const byProduct = new Map<string, number>()
  for (const r of list) {
    byType.set(r.event_type, (byType.get(r.event_type) ?? 0) + 1)
    byProduct.set(r.product, (byProduct.get(r.product) ?? 0) + 1)
  }

  console.log('\n按事件类型：')
  for (const [k, v] of [...byType].sort((a, b) => b[1] - a[1])) console.log(`  ${String(k).padEnd(16)} ${v}`)
  console.log('\n按产品端：')
  for (const [k, v] of [...byProduct].sort((a, b) => b[1] - a[1])) console.log(`  ${String(k).padEnd(16)} ${v}`)

  const sample = list[0]
  console.log('\n样例（最新一条）：')
  console.log(`  event       = ${sample.event}`)
  console.log(`  event_type  = ${sample.event_type}`)
  console.log(`  page_code   = ${sample.page_code}`)
  console.log(`  element     = ${sample.element ?? ''}`)
  console.log(`  page_parameters    = ${sample.page_parameters ?? ''}`)
  console.log(`  element_parameters = ${sample.element_parameters ?? ''}`)
  console.log('\n✅ 验证完成。')
}

main().catch((err) => {
  console.error('❌ verify 失败：', err)
  process.exitCode = 1
})
