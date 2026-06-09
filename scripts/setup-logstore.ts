/**
 * 一次性环境准备：为 logstore 建立索引，便于上报后用 SQL/查询验证。
 *
 *   npm run setup
 *
 * 幂等：若索引已存在则跳过。需要 admin/写索引权限（本机 aliyun CLI 已配置）。
 */
import ALYLog from '@alicloud/log'
import { DEFAULT_TARGET, loadCredentials } from './credentials'

/** 关键字段的索引配置（含全文索引 + 常用字段列索引） */
const INDEX_CONFIG = {
  line: {
    token: [
      ',', ' ', "'", '"', ';', '=', '(', ')', '[', ']', '{', '}', '?', '@', '&', '<', '>', '/', ':', '\n', '\t', '\r',
    ],
    caseSensitive: false,
    chn: false,
  },
  keys: {
    event: { type: 'text', token: ['.', ' '], caseSensitive: false, chn: false, doc_value: true },
    event_id: { type: 'text', token: ['_'], caseSensitive: false, chn: false, doc_value: true },
    product: { type: 'text', token: [' '], caseSensitive: false, chn: false, doc_value: true },
    event_type: { type: 'text', token: ['_'], caseSensitive: false, chn: false, doc_value: true },
    page_code: { type: 'text', token: ['_'], caseSensitive: false, chn: false, doc_value: true },
    element: { type: 'text', token: ['_'], caseSensitive: false, chn: false, doc_value: true },
    distinct_id: { type: 'text', token: ['_'], caseSensitive: false, chn: false, doc_value: true },
    session_id: { type: 'text', token: ['_'], caseSensitive: false, chn: false, doc_value: true },
    subscription: { type: 'text', token: [' '], caseSensitive: false, chn: false, doc_value: true },
  },
}

async function main() {
  const { project, logstore, endpoint, region } = DEFAULT_TARGET
  const client = new ALYLog({ ...loadCredentials(), endpoint, region })

  console.log(`索引配置：project=${project} logstore=${logstore}`)

  let exists = false
  try {
    await client.getIndexConfig(project, logstore)
    exists = true
  } catch {
    exists = false
  }

  try {
    if (exists) {
      await client.updateIndex(project, logstore, INDEX_CONFIG)
      console.log('✅ 索引已存在，已更新为最新配置。')
    } else {
      await client.createIndex(project, logstore, INDEX_CONFIG)
      console.log('✅ 索引创建成功。')
    }
  } catch (err) {
    const msg = (err as Error).message || String(err)
    if (/IndexAlreadyExist/i.test(msg)) {
      console.log('ℹ️ 索引已存在，跳过。')
    } else {
      throw err
    }
  }
  console.log('提示：索引生效通常需要约 1 分钟，之后 `npm run verify` 可查询到数据。')
}

main().catch((err) => {
  console.error('❌ setup 失败：', err)
  process.exitCode = 1
})
