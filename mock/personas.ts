/**
 * 生成用户画像 + 会话上下文（一个虚拟访客的一次会话）。
 */
import {
  newDistinctId,
  newSessionId,
  newUserId,
  type Product,
  PRODUCTS,
  SUBSCRIPTIONS,
  SessionContext,
} from '../telescope'
import { makeAttribution, makeDevice, makeGeo, makeViewport } from './browser-env'
import type { Rng } from './random'

/** 各产品端的站点域名 */
const PRODUCT_HOSTS: Record<Product, string> = {
  [PRODUCTS.ostripo]: 'app.ostripo.com',
  [PRODUCTS.landtripo]: 'app.landtripo.cn',
  [PRODUCTS.jjb]: 'app.jujubit.com',
  [PRODUCTS.hm]: 'app.hollymolly.com',
}

/** 产品端分布：海外版为主（PRD"海外版存量事件按新规范初始化"） */
const PRODUCT_WEIGHTS: [Product, number][] = [
  [PRODUCTS.ostripo, 6],
  [PRODUCTS.landtripo, 3],
  [PRODUCTS.jjb, 1],
  [PRODUCTS.hm, 1],
]

const FIRST_NAMES = ['zhang_san', 'li_si', 'wang_wu', 'alex', 'mia', 'kenji', 'sofia']

export interface Persona {
  product: Product
  host: string
  loggedIn: boolean
  context: SessionContext
}

export function makePersona(rng: Rng): Persona {
  const product = rng.weighted(PRODUCT_WEIGHTS)
  const host = PRODUCT_HOSTS[product]
  const device = makeDevice(rng)
  const geo = makeGeo(rng)
  const attribution = makeAttribution(rng, host)
  const viewport = makeViewport(device, rng)

  const loggedIn = rng.bool(0.6)
  const distinct_id = newDistinctId(rng.next)
  const name = rng.pick(FIRST_NAMES)

  const context = new SessionContext({
    session_id: newSessionId(rng.next),
    device,
    geo,
    attribution,
    user: {
      distinct_id,
      ...(loggedIn
        ? {
            user_id: newUserId(rng.next),
            email: `${name}@example.com`,
            user_name: name,
            subscription: rng.pick(SUBSCRIPTIONS),
          }
        : { subscription: 'free' }),
    },
    page: {
      current_url: attribution.session_entry_url ?? `https://${host}/`,
      host,
      referrer: attribution.session_entry_referrer ?? '',
      referring_domain: attribution.session_entry_referring_domain ?? '',
      viewport_width: viewport.width,
      viewport_height: viewport.height,
    },
  })

  return { product, host, loggedIn, context }
}
