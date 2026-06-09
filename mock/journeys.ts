/**
 * 模拟真实用户在 Nuxt 应用内的浏览路径，产出符合规范的埋点序列：
 *   page_show →（element_show / element_click / element_task）* →（偶发 page_refresh）→ page_leave → 路由跳转
 */
import type { Parameters, PageCode, Telescope } from '../telescope'
import { PAGES } from '../telescope'
import type { Persona } from './personas'
import type { Rng } from './random'

/** 每个页面上可交互的元素（element）及其私参生成器 */
interface ElementSpec {
  element: string
  type: 'show' | 'click' | 'task'
  module: string
  params?: (rng: Rng) => Parameters
}

const E = (
  element: string,
  type: ElementSpec['type'],
  module: string,
  params?: ElementSpec['params'],
): ElementSpec => ({ element, type, module, params })

const PAGE_ELEMENTS: Partial<Record<PageCode, ElementSpec[]>> = {
  [PAGES.home]: [
    E('hero_banner', 'show', 'hero'),
    E('pricing_plan_cta', 'click', 'hero', () => ({ goto: 'pricing' })),
    E('start_create_button', 'click', 'hero', () => ({ goto: 'workspace' })),
    E('gallery_card', 'click', 'gallery', (r) => ({ content_id: `c_${r.int(1000, 9999)}` })),
  ],
  [PAGES.pricing]: [
    E('plan_card', 'show', 'plans', (r) => ({ plan: r.pick(['basic', 'pro', 'enterprise']) })),
    E('pro_subscribe_button', 'task', 'plans', (r) => ({
      plan: 'pro',
      amount: r.pick([19, 39, 199]),
      currency: 'USD',
      status: r.bool(0.8) ? 'success' : 'failed',
    })),
    E('faq_item', 'click', 'faq'),
  ],
  [PAGES.assets]: [
    E('asset_card', 'show', 'asset_list', (r) => ({ model_numbers: r.int(1, 24) })),
    E('asset_card', 'click', 'asset_list', (r) => ({ project_id: `proj_${r.int(100000, 999999)}` })),
    E('upload_button', 'click', 'toolbar'),
  ],
  [PAGES.workspace]: [
    E('import_asset_button', 'click', 'top_toolbar'),
    E('restore_button', 'click', 'top_toolbar', () => ({
      button_location: 'top_toolbar',
      previous_action: 'delete_element',
    })),
    E('generate_entry', 'click', 'sidebar', () => ({ goto: 'workspace_generate' })),
  ],
  [PAGES.workspace_generate]: [
    E('prompt_input', 'show', 'generator'),
    E('generate_button', 'task', 'generator', (r) => ({
      model_version: r.pick(['v2.0', 'v2.5', 'v3.0']),
      model_numbers: r.int(1, 4),
      status: r.bool(0.85) ? 'success' : 'failed',
    })),
    E('upload_image_button', 'click', 'generator', () => ({ goto: 'workspace_generate_image' })),
  ],
  [PAGES.workspace_generate_image]: [
    E('image_dropzone', 'show', 'image_panel'),
    E('image_to_model_button', 'task', 'image_panel', (r) => ({
      model_version: r.pick(['v2.5', 'v3.0']),
      status: 'success',
    })),
  ],
  [PAGES.workspace_texture]: [
    E('texture_style_card', 'show', 'texture_panel'),
    E('apply_texture_button', 'task', 'texture_panel', (r) => ({
      texture_type: r.pick(['pbr', 'stylized', 'realistic']),
      status: r.bool(0.9) ? 'success' : 'failed',
    })),
  ],
  [PAGES.workspace_rigging]: [
    E('auto_rig_button', 'task', 'rig_panel', (r) => ({ status: r.bool(0.8) ? 'success' : 'failed' })),
  ],
  [PAGES.gamehub]: [
    E('game_card', 'show', 'game_list'),
    E('play_button', 'click', 'game_list', (r) => ({ content_id: `game_${r.int(1, 200)}` })),
  ],
}

/** 路由跳转图：从某页可能去往的下一页 */
const NAV_GRAPH: Partial<Record<PageCode, PageCode[]>> = {
  [PAGES.home]: [PAGES.pricing, PAGES.workspace, PAGES.assets, PAGES.gamehub],
  [PAGES.pricing]: [PAGES.workspace, PAGES.home],
  [PAGES.assets]: [PAGES.workspace, PAGES.home],
  [PAGES.workspace]: [PAGES.workspace_generate, PAGES.assets],
  [PAGES.workspace_generate]: [PAGES.workspace_generate_image, PAGES.workspace_texture],
  [PAGES.workspace_generate_image]: [PAGES.workspace_texture],
  [PAGES.workspace_texture]: [PAGES.workspace_rigging, PAGES.workspace],
  [PAGES.workspace_rigging]: [PAGES.assets],
  [PAGES.gamehub]: [PAGES.home],
}

const START_PAGES: [PageCode, number][] = [
  [PAGES.home, 5],
  [PAGES.pricing, 2],
  [PAGES.workspace, 2],
  [PAGES.assets, 1],
]

function pageParamsFor(page: PageCode, rng: Rng): Parameters | undefined {
  if (page === PAGES.workspace || page.startsWith('workspace_')) {
    return { workspace_mode: rng.pick(['edit', 'view']), unsaved_changes: rng.bool(0.3) }
  }
  return undefined
}

function urlFor(host: string, page: PageCode, rng: Rng): string {
  if (page.startsWith('workspace')) return `https://${host}/${page}/proj_${rng.int(100000, 999999)}`
  return `https://${host}/${page === PAGES.home ? '' : page}`
}

export interface PlayResult {
  emitted: number
}

/**
 * 播放一次用户会话。最多产出 `maxEvents` 条事件（用于精确控制总量）。
 */
export function playJourney(
  t: Telescope,
  persona: Persona,
  rng: Rng,
  opts: { startTime: number; maxEvents: number },
): PlayResult {
  let count = 0
  let clock = opts.startTime
  const can = () => count < opts.maxEvents
  const tick = (min: number, max: number) => {
    clock += rng.int(min, max)
    return clock
  }

  let page: PageCode = rng.weighted(START_PAGES)
  const maxPages = rng.int(2, 5)

  for (let step = 0; step < maxPages && can(); step++) {
    // 路由跳转更新页面态
    persona.context.navigate({ current_url: urlFor(persona.host, page, rng) })

    // 页面曝光
    const pageParams = pageParamsFor(page, rng)
    t.pageShow(page, pageParams, tick(200, 1200))
    count++

    // 元素交互
    const specs = PAGE_ELEMENTS[page] ?? []
    const interactions = rng.shuffle(specs).slice(0, rng.int(1, Math.min(3, specs.length)))
    for (const spec of interactions) {
      if (!can()) break
      const params: Parameters = { module: spec.module, ...(spec.params?.(rng) ?? {}) }
      const at = tick(300, 2500)
      if (spec.type === 'show') t.elementShow(page, spec.element, params, pageParams, at)
      else if (spec.type === 'task') t.elementTask(page, spec.element, params, pageParams, at)
      else t.elementClick(page, spec.element, params, pageParams, at)
      count++
    }

    // 偶发页面刷新
    if (can() && rng.bool(0.12)) {
      t.pageRefresh(page, pageParams, tick(100, 600))
      count++
    }

    // 页面离开（带 duration）
    if (!can()) break
    t.pageLeave(page, pageParams, tick(500, 4000))
    count++

    // 选择下一页
    const nexts = NAV_GRAPH[page]
    if (!nexts || !nexts.length) break
    page = rng.pick(nexts)
  }

  return { emitted: count }
}
