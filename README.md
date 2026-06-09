# tracking-smoke-test —— 自研埋点全链路冒烟验证

模拟 **Nuxt4 前端架构** 的自研埋点 SDK（**Telescope**），通过阿里云 **SLS 开源 Node SDK（`@alicloud/log`）** 把 **100 条符合规范的埋点** 上报到日志库，并打通到数仓与交互式查询的**完整数据链路**：

```mermaid
flowchart LR
  A["前端 Telescope SDK<br/>公参注入·规范校验·批量队列"] -->|"@alicloud/log<br/>PutLogs (Protobuf)"| B["SLS Logstore<br/>telescope-smoke-test"]
  B -->|"按时间窗口同步"| C["DataWorks 数据集成<br/>LogHub → ODPS"]
  C -->|"写入分区 ds"| D["MaxCompute ODS<br/>stg_tripo_event_smoke"]
  D -.->|"IMPORT FOREIGN SCHEMA<br/>零搬迁映射"| E["Hologres 外部表<br/>odps_fdw / mc_ods"]
  E -->|"PostgreSQL 协议 :80<br/>AK 即账号密码"| F["DataGrip<br/>交互式查询"]
```

> **本仓库 = 链路的前两段（埋点产生 + 上报）的可运行代码**；后三段（入仓 / 映射 / 查询）是阿里云侧基础设施配置，完整复盘见飞书 Wiki：
> 📄 [**Tripo 埋点全链路实战：从 Mock 埋点到 DataGrip 查询**](https://a9ihi0un9c.feishu.cn/docx/S8LLd4n9DoXLLzxpOCTc0SaznWh)

| 项目 | logstore | 地域 | 公网 Endpoint |
| --- | --- | --- | --- |
| `telescope-test` | `telescope-smoke-test` | 华北2（北京）`cn-beijing` | `cn-beijing.log.aliyuncs.com` |

埋点结构严格对齐《自研SDK上报埋点PRD · Tripo埋点规范》：

```
事件 = A.B.D.事件 + 私参 + 公参
       ┬ ┬ ┬ ┬
       │ │ │ └ event_type：page_show / page_leave / element_click / element_task ...
       │ │ └── element（元素，页面级事件为空）
       │ └──── page_code（页面）
       └────── product（产品端：ostripo / landtripo / jjb / hm）
```

---

## 快速开始

```bash
npm install

# 1）（一次性）为 logstore 建查询索引，便于上报后验证
npm run setup

# 2）本地干跑：只生成 100 条并打印分布，不上报
npm run mock:dry

# 3）真实上报 100 条到 SLS
npm run mock

# 4）查询 SLS 确认数据已写入（索引生效约需 1 分钟）
npm run verify

# 5）运行测试（离线、确定性，47 用例）
npm test
```

### 凭证

无需手动配置：默认读取本机 **aliyun CLI**（`~/.aliyun/config.json` 当前 profile）。
也可用环境变量覆盖（见 `.env.example`）：`ALIBABA_CLOUD_ACCESS_KEY_ID` / `ALIBABA_CLOUD_ACCESS_KEY_SECRET`。

> ⚠️ 本仓库**不包含任何密钥**；`.env` 已在 `.gitignore` 中。请勿提交真实 AK。

---

## 架构

```
personas（访客画像）
   └─ Telescope SDK（公参注入 / 私参 / event_id / 规范校验 / user_path / 批量队列）
         └─ Transport
              ├─ SlsTransport  → @alicloud/log.postLogStoreLogs（PutLogs, Protobuf）→ SLS
              └─ MemoryTransport（DRY_RUN / 单测）
```

### 目录结构

```
telescope/                 自研埋点 SDK（可整体拷贝进真实 Nuxt 工程）
├── enums.ts               PRD 枚举：产品端 / 事件类型 / 页面 / action 短名映射
├── types.ts               TrackingEvent / CommonParams（公参）/ Parameters（私参）
├── ids.ts                 event_id / session_id / distinct_id / device_id 生成
├── context.ts             SessionContext：设备/用户/归因/地理 + 路由页面态
├── common-params.ts       由上下文组装公参（SDK 自动上报）
├── event-builder.ts       组装事件名 A.B[.D].事件 与核心字段
├── validator.ts           规范校验：枚举、命名（小写下划线）、$ 前缀、页面/元素匹配
├── serializer.ts          拍平为 SLS 字符串 KV，嵌套对象 → JSON
├── core.ts                Telescope 类：track / pageShow / elementClick ... / flush
└── transports/
    ├── sls.ts             SLS 传输层（@alicloud/log）
    └── memory.ts          内存传输层

app/                       Nuxt4 接入层（用最小 nuxt-shim 复刻 Nuxt API 契约）
├── plugins/telescope.client.ts   Nuxt 插件：初始化 SDK、注入 $telescope
├── composables/useTracking.ts    组合式函数：useTracking() / useTelescope()
└── nuxt-shim.ts                   defineNuxtPlugin / useNuxtApp / useRuntimeConfig 替身

mock/                      前端行为模拟
├── browser-env.ts         设备/浏览器/屏幕/地理/UTM 画像
├── personas.ts            访客 + 会话上下文
├── journeys.ts            真实浏览路径（页面图 + 元素交互 + 停留时长）
├── generate.ts            生成编排（被 run.ts 与测试共用）
└── run.ts                 入口：产出并上报 N=100 条

scripts/
├── credentials.ts         凭证/目标加载（env > aliyun CLI）
├── setup-logstore.ts      建索引
└── verify.ts              查询校验

test/                      Vitest 测试项目（7 文件 / 47 用例）
```

---

## 上报字段（对齐底表 `silver.clean_tripo_event`）

一条事件被拍平为一条 SLS 日志（所有 value 为字符串，嵌套字段为 JSON 串）：

| 字段 | 说明 |
| --- | --- |
| `event_id` | 事件唯一 ID `evt_<yyyymmdd>_<ts>_<rand>` |
| `event` | 事件名 `product.page[.element].action` |
| `product` / `event_type` / `page_code` / `element` | 端 / 事件类型 / 页面 / 元素 |
| `page_parameters` / `element_parameters` | 私参（JSON）；`page_leave` 含 `duration` |
| `user_path` | 用户路径（点击/任务节点入栈，JSON 数组） |
| 公参 | `distinct_id` `user_id` `session_id` `device_*` `browser*` `os` `screen_*` `viewport_*` `current_url` `referrer` `geoip_*` `lib` `timestamp` ... |

SLS 上报实测结果：

![SLS 验证结果](docs/assets/verify-result.png)

---

## 下游数据链路（SLS → DataWorks → MaxCompute → Hologres → DataGrip）

埋点落到 SLS 之后，如何进数仓、并被像普通数据库一样查询。**完整步骤、命令与踩坑见 [飞书 Wiki](https://a9ihi0un9c.feishu.cn/docx/S8LLd4n9DoXLLzxpOCTc0SaznWh)**，此处仅给要点与验证命令。

### ① 入仓：DataWorks 数据集成（LogHub → MaxCompute）

同步任务 `di_sls_to_ods_smoke`：**LogHub Reader**（数据源 = SLS）→ **ODPS Writer**（写 `stg_tripo_event_smoke`，按 `ds` 分区，truncate 覆盖）。

> ❗ **最大的坑——时间格式**：LogHub Reader 的 `beginDateTime`/`endDateTime` 要求 **14 位 `yyyyMMddHHmmss`**。
> 调度参数应配 `startTime = $[yyyymmddhh24miss-1]`、`endTime = $[yyyymmddhh24miss]`（卡整天用 `$[yyyymmdd000000-1]` / `$[yyyymmdd000000]`）。
> 写成 8 位 `$[yyyymmdd-1]` 会报 `Invalid DateTime[20260608]`。

### ② 验证 MaxCompute 落库（pyodps）

```bash
pip install pyodps
```
```python
from odps import ODPS
o = ODPS('<AK_ID>', '<AK_SECRET>', project='df_cb_411015',
         endpoint='http://service.cn-beijing.maxcompute.aliyun.com/api')
# MaxCompute 默认禁止全表扫描，查询必须带分区谓词
with o.execute_sql("select count(*) c from stg_tripo_event_smoke where ds='20260608'").open_reader() as r:
    print(list(r))
```

### ③ Hologres 外部表映射（对标 Athena，零搬迁）

Hologres 兼容 **PostgreSQL 11 协议**，内置 `odps_fdw`（server 名 `odps_server`）。一条 SQL 即可把 MaxCompute 表映射成外部表，**数据不搬家、查询下推**：

```sql
CREATE SCHEMA IF NOT EXISTS mc_ods;
IMPORT FOREIGN SCHEMA "df_cb_411015" LIMIT TO (stg_tripo_event_smoke)
  FROM SERVER odps_server INTO mc_ods
  OPTIONS (if_table_exist 'update', if_unsupported_type 'error');
SELECT ds, count(*) FROM mc_ods.stg_tripo_event_smoke WHERE ds = '20260608';
```

> ⚠️ **外部表是「库（database）」级对象**：A 库建的表在 B 库不可见。务必建在团队实际工作库，否则会出现「DataGrip 查得到、控制台看不到」。

### ④ DataGrip 连接（PostgreSQL 驱动）

| 字段 | 值 |
| --- | --- |
| Host | `hgpostcn-cn-n2w4svirk006-cn-beijing.hologres.aliyuncs.com` |
| Port | `80` |
| Database | `test` |
| User / Password | **AccessKey ID** / **AccessKey Secret** |
| sslmode | `disable`（实例未开 SSL） |

连上后即可在 `mc_ods` schema 下像查普通 PG 表一样查埋点。

---

## 踩坑速查

| 现象 | 根因 | 解法 |
| --- | --- | --- |
| `Invalid DateTime[20260608]` | LogHub 要 14 位时间，给了 8 位 | `$[yyyymmddhh24miss-1]` / `$[yyyymmddhh24miss]` |
| `denied by sts or ram, log:GetProject` | DI 数据源缺 SLS 读权限 | 附加 `AliyunLogReadOnlyAccess` |
| 分区行数远多于 100 | LogHub 按时间窗口全量读 + 多轮上报累积 | 正常；要净值则清空/换 logstore 再卡整天跑 |
| `please specify partition predicates` | MaxCompute 禁全表扫描 | 查询带 `where ds='...'` |
| DataGrip 查得到、Holo 控制台看不到 | 外部表是库级对象，建错库 | 在团队工作库 `test` 重建映射 |
| `GRANT is not supported in SPM` | `test` 库是简单权限模式 | 无需 GRANT，组角色自动有权限 |

---

## 设计说明

- **为何用 `@alicloud/log`？** 官方 Tea 风格 SDK `@alicloud/sls20201230` 的 `PutLogs` 依赖 `gateway-sls`，当前版本对 Protobuf 请求体序列化存在缺陷（`bytesLength` 读 null 报错），数据面无法直接用；其 `PutWebtracking` 又要求 logstore 开启 web tracking 且生效有延迟。因此数据面统一采用实测可用的 **`@alicloud/log`（`postLogStoreLogs`）**。
- **公参自动上报**：业务侧只需 `useTracking().trackClick('workspace','restore_button',{...})`，公参由 SDK 从上下文自动补全。
- **规范即代码**：`validator.ts` 落地 PRD 命名准则（小写下划线、禁止 `$` 前缀、页面/元素匹配等），`validate:true` 时不合规事件直接抛错，CI/测试可拦截。
- **确定性**：`mock` 使用可复现随机源（`MOCK_SEED` 可调），相同 seed 产出相同序列，便于测试与排查。

---

## npm scripts

| 命令 | 作用 |
| --- | --- |
| `npm run setup` | 为 logstore 建查询索引（幂等） |
| `npm run mock` | 生成并真实上报 100 条到 SLS |
| `npm run mock:dry` | 仅本地生成与打印，不上报 |
| `npm run verify` | 查询 SLS 确认写入（`VERIFY_MINUTES` / `VERIFY_QUERY` 可调） |
| `npm test` | 运行 Vitest 测试（离线，47 用例） |
| `npm run typecheck` | TypeScript 类型检查 |

可用环境变量：`MOCK_EVENT_COUNT`（默认 100）、`MOCK_SEED`、`MOCK_BATCH`、`SLS_PROJECT`、`SLS_LOGSTORE`、`SLS_REGION`、`SLS_ENDPOINT`。

---

## 后续：Hologres 流式接入（规划中）

把当前 DataWorks 离线 T+1 升级为 **SLS → Hologres 近实时**，让埋点分钟级/秒级可查。候选方案：

1. **SLS 实时消费 + Flink**：Logstore 消费组 → 实时计算 → Hologres 实时写入（吞吐 / exactly-once 最可控）。
2. **Hologres 直连 SLS**：用实时数据同步 / 实时物化直接对接 SLS（链路最短）。
3. **外部表 + Dynamic Table 增量**：在现有 `mc_ods` 外部表上做增量物化（复用本仓库已搭好的映射）。
