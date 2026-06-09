/** 可复现的随机源（mulberry32）+ 取样辅助 */

export interface Rng {
  next(): number
  int(minInclusive: number, maxInclusive: number): number
  pick<T>(arr: readonly T[]): T
  weighted<T>(items: readonly [T, number][]): T
  bool(p?: number): boolean
  shuffle<T>(arr: readonly T[]): T[]
}

export function createRng(seed = 0x9e3779b9): Rng {
  let a = seed >>> 0
  const next = () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const rng: Rng = {
    next,
    int: (min, max) => Math.floor(next() * (max - min + 1)) + min,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    weighted: (items) => {
      const total = items.reduce((s, [, w]) => s + w, 0)
      let r = next() * total
      for (const [v, w] of items) {
        if ((r -= w) <= 0) return v
      }
      return items[items.length - 1][0]
    },
    bool: (p = 0.5) => next() < p,
    shuffle: (arr) => {
      const a2 = [...arr]
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1))
        ;[a2[i], a2[j]] = [a2[j], a2[i]]
      }
      return a2
    },
  }
  return rng
}
