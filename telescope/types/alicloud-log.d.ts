/**
 * 为 @alicloud/log（官方 SLS Node.js 开源 SDK，无内置 d.ts）补充最小类型声明。
 * 仅声明本项目用到的 postLogStoreLogs / createIndex / getLogs 等。
 */
declare module '@alicloud/log' {
  export interface ALYLogConfig {
    accessKeyId: string
    accessKeySecret: string
    /** 形如 cn-beijing.log.aliyuncs.com */
    endpoint: string
    /** 形如 cn-beijing */
    region?: string
    securityToken?: string
    net?: string
  }

  export interface ALYLogItem {
    /** 秒级时间戳 */
    timestamp: number
    content: Record<string, string>
  }

  export interface PostLogStoreLogsData {
    logs: ALYLogItem[]
    topic?: string
    source?: string
    hashKey?: string
  }

  export interface GetLogsData {
    topic?: string
    query?: string
    line?: number
    offset?: number
    reverse?: boolean
  }

  export default class ALYLog {
    constructor(config: ALYLogConfig)
    postLogStoreLogs(
      projectName: string,
      logstoreName: string,
      data: PostLogStoreLogsData,
      options?: unknown,
    ): Promise<unknown>
    getLogs(
      projectName: string,
      logstoreName: string,
      from: Date,
      to: Date,
      data?: GetLogsData,
      options?: unknown,
    ): Promise<unknown>
    getIndexConfig(projectName: string, logstoreName: string, options?: unknown): Promise<unknown>
    createIndex(
      projectName: string,
      logstoreName: string,
      index: unknown,
      options?: unknown,
    ): Promise<unknown>
    updateIndex(
      projectName: string,
      logstoreName: string,
      index: unknown,
      options?: unknown,
    ): Promise<unknown>
    getLogStore(projectName: string, logstoreName: string, options?: unknown): Promise<unknown>
    updateLogStore(
      projectName: string,
      logstoreName: string,
      data: unknown,
      options?: unknown,
    ): Promise<unknown>
  }
}
