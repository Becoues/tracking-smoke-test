/**
 * 凭证与 SLS 目标配置加载。
 *
 * 优先级：环境变量 > 本地 aliyun CLI 凭证（~/.aliyun/config.json 的当前 profile）。
 * 本机已用 admin 权限配置 aliyun CLI，因此默认无需额外设置即可运行。
 */
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { SlsCredentials } from '../telescope'

export interface SlsTarget {
  region: string
  endpoint: string
  project: string
  logstore: string
}

export const DEFAULT_TARGET: SlsTarget = {
  region: process.env.SLS_REGION ?? 'cn-beijing',
  endpoint: process.env.SLS_ENDPOINT ?? 'cn-beijing.log.aliyuncs.com',
  project: process.env.SLS_PROJECT ?? 'telescope-test',
  logstore: process.env.SLS_LOGSTORE ?? 'telescope-smoke-test',
}

interface AliyunProfile {
  name: string
  mode?: string
  access_key_id?: string
  access_key_secret?: string
  sts_token?: string
  region_id?: string
}

interface AliyunConfig {
  current: string
  profiles: AliyunProfile[]
}

function fromAliyunCli(): SlsCredentials | null {
  try {
    const path = join(homedir(), '.aliyun', 'config.json')
    const cfg = JSON.parse(readFileSync(path, 'utf8')) as AliyunConfig
    const profile =
      cfg.profiles.find((p) => p.name === cfg.current) ?? cfg.profiles[0]
    if (!profile?.access_key_id || !profile.access_key_secret) return null
    return {
      accessKeyId: profile.access_key_id,
      accessKeySecret: profile.access_key_secret,
      securityToken: profile.sts_token || undefined,
    }
  } catch {
    return null
  }
}

export function loadCredentials(): SlsCredentials {
  const id = process.env.ALIBABA_CLOUD_ACCESS_KEY_ID
  const secret = process.env.ALIBABA_CLOUD_ACCESS_KEY_SECRET
  if (id && secret) {
    return {
      accessKeyId: id,
      accessKeySecret: secret,
      securityToken: process.env.ALIBABA_CLOUD_SECURITY_TOKEN || undefined,
    }
  }
  const fromCli = fromAliyunCli()
  if (fromCli) return fromCli
  throw new Error(
    '未找到阿里云凭证：请设置 ALIBABA_CLOUD_ACCESS_KEY_ID/SECRET，或先用 `aliyun configure` 配置本地 CLI。',
  )
}
