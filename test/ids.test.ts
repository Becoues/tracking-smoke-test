import { describe, expect, it } from 'vitest'
import { newDeviceId, newDistinctId, newEventId, newSessionId, newUserId, randHex } from '../telescope'

describe('ID 生成', () => {
  it('event_id 格式 evt_<yyyymmdd>_<ts>_<rand5>', () => {
    const ts = Date.UTC(2026, 5, 8, 12, 0, 0) // 2026-06-08
    const id = newEventId(ts, () => 0.5)
    expect(id).toMatch(/^evt_20260608_\d+_[0-9a-f]{5}$/)
    expect(id).toContain(String(ts))
  })

  it('各类 ID 前缀正确', () => {
    expect(newDistinctId(() => 0.1)).toMatch(/^d_[0-9a-f]{12}$/)
    expect(newDeviceId(() => 0.1)).toMatch(/^dev_[0-9a-f]{12}$/)
    expect(newSessionId(() => 0.1)).toMatch(/^sess_[0-9a-f]{10}$/)
    expect(newUserId(() => 0.1)).toMatch(/^u_[0-9a-f]{8}$/)
  })

  it('randHex 长度正确且为十六进制', () => {
    expect(randHex(8, () => 0.99)).toMatch(/^[0-9a-f]{8}$/)
  })

  it('多次生成不重复（随机源）', () => {
    const set = new Set(Array.from({ length: 500 }, () => newEventId()))
    expect(set.size).toBe(500)
  })
})
