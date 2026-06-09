import ALYLog from '@alicloud/log'
import { toSlsLogItem } from '../serializer'
import type { TrackingEvent, Transport } from '../types'

export interface SlsCredentials {
  accessKeyId: string
  accessKeySecret: string
  securityToken?: string
}

export interface SlsTransportOptions {
  /** 形如 cn-beijing.log.aliyuncs.com */
  endpoint: string
  /** 形如 cn-beijing */
  region: string
  project: string
  logstore: string
  credentials: SlsCredentials
  /** 日志 source（默认 mock-nuxt-client） */
  source?: string
  /** 日志 topic（默认 telescope） */
  topic?: string
  /** 上报回调，便于运行时打点/统计 */
  onSend?: (count: number) => void
}

/**
 * SLS 传输层：使用阿里云 SLS 官方开源 Node.js SDK（@alicloud/log）的
 * postLogStoreLogs 接口，将一批埋点事件以 PutLogs（Protobuf）写入 logstore。
 *
 * 说明：阿里云 Tea 风格的 @alicloud/sls20201230 在当前 gateway-sls 版本下
 * PutLogs 的 protobuf 序列化存在缺陷，因此数据面统一走 @alicloud/log。
 */
export class SlsTransport implements Transport {
  readonly name = 'sls'
  private readonly client: ALYLog
  private readonly opts: Required<Omit<SlsTransportOptions, 'onSend' | 'credentials'>> &
    Pick<SlsTransportOptions, 'onSend'>

  constructor(options: SlsTransportOptions) {
    this.client = new ALYLog({
      accessKeyId: options.credentials.accessKeyId,
      accessKeySecret: options.credentials.accessKeySecret,
      securityToken: options.credentials.securityToken,
      endpoint: options.endpoint,
      region: options.region,
    })
    this.opts = {
      endpoint: options.endpoint,
      region: options.region,
      project: options.project,
      logstore: options.logstore,
      source: options.source ?? 'mock-nuxt-client',
      topic: options.topic ?? 'telescope',
      onSend: options.onSend,
    }
  }

  async send(events: TrackingEvent[]): Promise<void> {
    if (!events.length) return
    const logs = events.map(toSlsLogItem)
    await this.client.postLogStoreLogs(this.opts.project, this.opts.logstore, {
      logs,
      topic: this.opts.topic,
      source: this.opts.source,
    })
    this.opts.onSend?.(events.length)
  }
}
