/**
 * ID 生成工具。
 *
 * PRD 6.4 评审结论："暂不生成每一条上报日志的 ID"；但 6.4 之后的上报案例中又给出了
 * event_id（evt_yyyymmdd_xxx）。为了让 silver 底表能按 event_id 去重/排查，这里默认生成
 * event_id；如需关闭可在 core 配置 `generateEventId: false`。
 */

const HEX = '0123456789abcdef'

/** 生成 n 位十六进制随机串 */
export function randHex(n: number, rnd: () => number = Math.random): string {
  let s = ''
  for (let i = 0; i < n; i++) s += HEX[Math.floor(rnd() * 16)]
  return s
}

/** yyyymmdd（UTC） */
function ymd(ts: number): string {
  const d = new Date(ts)
  const p = (x: number) => String(x).padStart(2, '0')
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}`
}

/** 事件唯一 ID：evt_<yyyymmdd>_<ts>_<rand5> */
export function newEventId(ts: number = Date.now(), rnd: () => number = Math.random): string {
  return `evt_${ymd(ts)}_${ts}_${randHex(5, rnd)}`
}

/** 匿名标识 distinct_id */
export function newDistinctId(rnd: () => number = Math.random): string {
  return `d_${randHex(12, rnd)}`
}

/** 设备 ID device_id */
export function newDeviceId(rnd: () => number = Math.random): string {
  return `dev_${randHex(12, rnd)}`
}

/** 会话 ID session_id */
export function newSessionId(rnd: () => number = Math.random): string {
  return `sess_${randHex(10, rnd)}`
}

/** 登录用户 ID user_id */
export function newUserId(rnd: () => number = Math.random): string {
  return `u_${randHex(8, rnd)}`
}
