# UI-R01 现有界面精修、夜间模式与连续交互

> 版本：1.0 · 2026-11-07 · 本地实现与复核完成，验收见 `docs/wp/status/UI-R01.md`。
> 执行对象：GPT 6.1 sol；一个实现者顺序完成本包，后台验证。
> 本包是前端维护合同，依据 [已批准修订](../cr/UI-R01-design-refresh.md)，不加入原 MVP-0 的 46 包计数。

## 0. 目标与交付定义

在当前可运行的 Thesis Sentinel 上完成 UI 精修：**沿用现有结构和业务流程，改好今日页、证据抽屉、共用控件，并让六个页面完整支持浅色/深色/跟随系统**。补齐抽屉开关连续性，保留键盘与错误处理。交付真实 React 页面、同步原型、测试和可检查的截图，而不只是效果图或独立 HTML。

| 项目 | 约定 |
| --- | --- |
| 建议分支 | `codex/ui-r01-refresh` |
| 本次检查的源码基线 | `5f9b11867582133b64bba193fb7382d5c6d12042`，分支 `codex/mac-native-recheck` |
| 兼容起点 | 已发布集成 `4f9e9d4a50d8f159f304c38d991e9dc109f1168e`；上面的本地基线在此基础上增加原生验收记录 |
| 原有可复用实现 | U-00 外壳、U-01 组件、U-02 今日/证据、U-03～U-07 各页、U-08 反馈 |
| 后端要求 | 零 RPC 修改、零数据库迁移、零服务算法修改 |
| 依赖要求 | 复用 React、Zustand、现有 SVG 图标、Vitest、Playwright；不新增包 |
| 交付状态 | `实现完成待主审`，不能自行写为已发布或最终 MVP 已验收 |

## 1. 开工检查与材料定位

### 1.1 先验证起点

从实际仓库根目录执行：

```bash
git status --short --branch
git rev-parse HEAD
git log -5 --oneline
git merge-base --is-ancestor 4f9e9d4a50d8f159f304c38d991e9dc109f1168e HEAD
```

最后一条应退出 0。若是更新且包含该集成的分支，先读相对基线的前端差异再继续；不要重置到旧版本。`main` 可能仍落后于集成分支，禁止盲目以 main 新建后重做旧工作。若对象不可得，可获取公开远端对应集成分支；无法确认完整实现时报告具体缺失。

交接时当前目录存在上一轮 `README.md` 修改、`design/brand/` 和 `design/ui-refresh-20261107/` 新文件；它们不是本包新写的业务代码。先记录真实状态，不覆盖或把所有脏文件一次性提交。当前交接材料尚未推送，不能假设另一台机器 clone 后会自动拥有它们。

本机材料目录：`/Users/lijiaxuan/.codex/worktrees/mac-native-recheck/JEV Stocks`。如果在新 worktree 开发，显式复制本工作包、CR、提示词、两张效果图及说明；需要品牌图标时只复制实际使用的图标。不要复制私人数据库、API 凭据或全部 `.dev-data`。

### 1.2 必读材料

| 材料 | 小节/用途 |
| --- | --- |
| [本次修订](../cr/UI-R01-design-refresh.md#1-对旧规范的有限修订) | 已裁定的原型、主题、所有权和动画变更 |
| [界面规范](../../03-界面设计规范.md#2-设计令牌) | 旧令牌、布局、文案和可访问性底线 |
| [U-01](../mvp0/U-01-components.md#5-接口规格) | 共用控件与浮层、焦点规则 |
| [U-02](../mvp0/U-02-today.md#5-接口规格) | 今日清单和判定动作 |
| [接口契约](../../05-接口契约.md) | `Inbox`、`DecisionDetail`、动作、数据状态；只读 |
| [改版说明](../../../design/ui-refresh-20261107/README.md) | 用户确认的方向和最小改动原则 |
| [浅色参考图](../../../design/ui-refresh-20261107/today-evidence-light.png) | 布局、卡片与阅读层级 |
| [深色参考图](../../../design/ui-refresh-20261107/today-evidence-dark.png) | 深色表面和整体方向 |
| [图标材料](../../../design/brand/sentinel-icon-20261107/README.md) | 可选的应用内品牌标记；不做系统图标切换 |

必须实际打开两张图并查看当前界面，不能只读提示词。图片中的错字、图标替换、概率条缺项、明亮原文底块和不同按钮位置不构成产品要求。优先顺序：本包的明确要求 → 未被修订的业务/可访问性规范 → 效果图的视觉方向。

## 2. 范围与复用边界

### 2.1 必须完成

1. 今日页和证据抽屉的视觉层级、间距、按钮主次与原文可读性。
2. 六页、启动/失败页、浮层、表单、提示、风险图表的完整双主题。
3. 设置页新增外观区：跟随系统、浅色、深色；持久化与无首屏主题闪换。
4. 抽屉进入/退出过渡、减少动态效果、键盘与快速操作安全。
5. 原型、规范和截图检查同步，完成新功能定向回归和现有完整门禁。

### 2.2 保持原状

- 六个路由与顺序：今日、持仓、交易、风险、扫描、设置。
- `PageFrame` 的主区/aside 结构；1200px 的 push/overlay 切换。
- 卡片排序、分组、数量、处理/撤销、分页/展开、扫描开始/取消/重试行为。
- 所有金额、收益、风险、模拟交易计算以及原始格式化精度。
- 密钥写入流程、SEC 外链 allowlist、证据偏移、模型问题集和缓存键。
- 实际引擎及其降级标识、数据时间、离线/演示数据标识。

本包不做定时扫描、托盘、引导流程、CSV、备份、聊天、行情新图表、AI 摘要、Windows 安装包、Dock 图标自动换色。不得为效果图增加业务字段或真实模型请求。

## 3. 文件修改白名单

路径均相对仓库根目录。下表是维护期的有限写权限，不改旧工作包的永久 owns；发现同路径有别的 agent 正在改，停止该部分并报告。

| 路径 | 允许的职责 |
| --- | --- |
| `apps/desktop/src/styles/tokens.css`、`base.css`、`layout.css` | 双主题令牌、外壳、排版、全局过渡；`styles/tokens.test.ts` 同步已批准时长 |
| `apps/desktop/index.html`、新 `apps/desktop/public/theme-init.js` | head 内前置主题初始化及主题 CSS 加载 |
| `apps/desktop/src/main.tsx`、`app/Application.tsx`、新 `apps/desktop/src/theme/` | 主题控制器、订阅、React hook、类型及单测 |
| `apps/desktop/src/shell/TopBar.tsx`、`NavRail.tsx`、`PageFrame.tsx`、`AppShell.tsx`、新 `configuration-notice.ts`、对应测试 | 保持布局的精修、aside 退出生命周期、重复配置提醒协调 |
| `apps/desktop/src/router/RouterView.tsx`、相关测试 | 移除页面位移、不丢路由焦点语义 |
| `apps/desktop/src/components/ui/components.css`、`Drawer.tsx`、`focus-layer.ts`、新 presence 辅助模块及相关测试/开发入口 | 公共视觉和抽屉生命周期；其他控件仅在共享样式无法解决时微调已有类名 |
| `apps/desktop/src/pages/today/` | 仅样式、呈现、选择/关闭生命周期及测试；`useInbox.ts`、`state.ts`、`useScanControl.ts` 业务实现只读 |
| `apps/desktop/src/components/evidence/` | 呈现顺序、退出保留及相关测试；不得改证据字符串切片规则/外链规则 |
| `apps/desktop/src/pages/scan/index.tsx`、`RunDetailDrawer.tsx`、`scan.css`、相关测试 | 复用抽屉退出协议，不改变扫描 hooks |
| `apps/desktop/src/pages/settings/index.tsx`、`settings.css`、新 `AppearanceSection.tsx`、相关测试 | 独立外观区；不修改 `useSettings.ts`、密钥及引擎保存逻辑 |
| `apps/desktop/src/pages/holdings/holdings.css`、`trading/trading.css`、`risk/risk.css` | 主题兼容、溢出和控件一致性；不改业务 TS/TSX |
| `apps/desktop/src/components/feedback/feedback.css` | 双主题适配；仅当确需消除重复展示时允许微调 `FeedbackHost.tsx`/`OfflineBanner.tsx` 及测试，不重构反馈队列 |
| `apps/desktop/src/i18n/zh-CN/common.ts`、`settings.ts`、`today.ts` | 新外观文案及明确的视觉文案调整，保留业务语义 |
| `apps/desktop/src/assets/brand/`（新目录，可选） | 从现有品牌候选复制压缩后的应用内小图；不引用整个母图文件包 |
| `design/prototype/css/tokens.css`、`base.css`、`layout.css`、`components.css`、`pages.css`、`index.html`、`gallery.html` | 同步主题和批准的视觉变更 |
| `design/prototype/js/app.js`、`render-ui.js`、`render-pages.js`、`render-pages2.js`、`proto-controls.js` | 同步页面顺序、外观控件；不改 mock 数据或原图标路径 |
| `scripts/check_contrast.py`、`scripts/tests/test_check_contrast.py` | 保留旧语义，增设深色/双主题检查及测试 |
| `apps/desktop/e2e/ui-refresh/`（新目录）、现有受影响 `*.test.tsx`/`*.spec.ts` | 本包定向与视觉测试；不得删除现有行为断言 |
| `docs/03-界面设计规范.md`、`docs/09-测试与评测.md`、`design/prototype/README.md` | 更新本次变化与测试命令，不重写无关章节 |
| 新 `docs/wp/status/UI-R01.md`、`design/ui-refresh-20261107/README.md` | 交付报告、证据和落地说明 |

`core/`、`contracts/`、Rust/平台层、锁文件、依赖清单、原始演示数据、JEVDB 源码、其他 agent 的 v1 工作全部只读。基于本包修订原型不等于可以重新生成全仓库。

## 4. 视觉规格

### 4.1 尺寸和布局

| 项目 | 要求 |
| --- | --- |
| 顶栏/底栏 | 保留 `--top-h: 56px`、`--status-h: 28px` |
| 导航 | 保留 `--nav-w: 68px`，条目 56px；六个现有图标路径不变 |
| 断点 | `>=1200px` push；`<1200px` overlay；导航文字仍按现有 1080px 断点隐藏，保留 title/aria-label |
| 抽屉宽度 | 保留 400px，极窄时 `max-width: calc(100vw - 16px)`；不照图片把抽屉加宽到 470px |
| 正文留白 | 宽窗口 32px，1024px 窗口 24px；主区不能因抽屉出现而横向溢出 |
| 卡片 | 10px 圆角、1px 细边、20px 内边距、卡间 12px；不叠大阴影 |
| 标题 | 页标题 24/32px、600；普通正文 14/22px；元数据 12/18px；公司名 14px，代码/数字沿用等宽 |
| 按钮 | 保留至少 32×32px 点击目标，32px 常规高度、6px 圆角，卡片操作自动换行 |
| 输入 | 常规 34–36px 高度；错误文本可见，不通过固定高度裁剪 |

不引入新字体下载或远程字体。沿用 IBM Plex 与现有中文平台字体；检查文件实际可用性，不能声称未加载的字体已生效。

### 4.2 今日卡片

头部：市场徽标 → 股票代码/名称 → 判定文字与图形 → 两位小数概率。长名称可省略，但有 title；代码、判定和概率不可被挤没。

正文：`你写过：` 对应原 `thesisStatement`；`证据：` 对应原证据文本。原文可用次级表面、8px 内边距与4–6px圆角区分，最多显示原有两行摘要，完整文本仍在抽屉。元数据降为辅助色并保留时间、披露类型和标题。

`查看原文` 是卡片唯一主视觉按钮；`仍然成立`、`修正逻辑` 保留为次级/文字样式；更多菜单仍包含准备卖出、忽略。不能将整张含按钮卡片变成嵌套 button。

左缘 2px 强调只表示当前打开的那张卡片，不能给所有“推翻”卡片加同样的选中边。判定严重度由标签表达。打开/关闭后选中状态正确更新，不能改变排序或数据。

### 4.3 证据抽屉

1. 头部保留判定、概率、关闭；标题使用真实股票/公司名称。
2. 披露元数据紧凑展示，仍完整保留标题、类型、时间、文件、合法外链与域名提示、演示数据说明。
3. 将判定时投资逻辑与失效条件移至原文前；逻辑已更新时仍显示版本提示。
4. 原文按现有偏移精确高亮，行高 1.6；深色高亮使用低亮度暖红背景，不用大面积白块。
5. 保留全部五项概率：相关、反对、矛盾、失效条件、支持。`killMet=null` 仍显示未设置，不转成 0。
6. 保留真实引擎、模型、问题集版本来源信息；不得硬编码 JEVDB 或使用图片里的概率。
7. 底部备注与四种操作可见；400px 宽度时采用两行：备注一行，按钮 flex-wrap；`仍然成立` 主按钮，其余为次级/文字按钮。窗口矮时中间正文独立滚动，footer 不遮挡最后一段。

### 4.4 其余五页与提示

持仓/交易/扫描表格保持列与数值精度；状态、悬停、选中、表头都使用主题令牌。风险热图保留正负号、数字、图例及无数据样式，SVD 条图仍有文字/表格替代。设置、菜单、确认框、Toast、禁用按钮、骨架与启动失败页必须跟随主题。

正常且配置完成的页面不显示配置横幅。全局与今日页同一配置缺失原因只出现一个可操作引导；今日页独立挂载开发入口没有全局外壳时仍显示本地引导。离线 banner 保持全局一个，卡片附近的短缓存说明可保留。配置/离线/核心错误是不同原因，可以同时展示，不能以“最多一个 banner”掩盖错误。不要重写现有正确的反馈协调逻辑。

## 5. 双主题令牌和对比度

浅色以现有第一个 `:root` 为基线，保留可访问性已验证颜色。深色全部定义在同一个 `tokens.css` 的 `:root[data-theme="dark"]`，示意起点如下，最终值以对比度实测为准：

| 令牌 | 深色起点 | 用途 |
| --- | --- | --- |
| `--paper` | `#1B1D22` | 页面背景 |
| `--surface` | `#24272D` | 卡片/表单 |
| `--surface-2` | `#2C3037` | 原文背景/表头 |
| `--ink` | `#EDEAE3` | 主文字/主按钮底 |
| `--on-ink` | `#1B1D22` | 主按钮文字 |
| `--ink-2` | `#B8BDC7` | 次级文字 |
| `--muted` | `#989FA9` | 元数据 |
| `--line` | `#3A3F48` | 分隔 |
| `--line-strong` | `#737C8C` | 可操作输入边界 |
| `--accent` / `--accent-text` / `--focus-ring` | `#EA8065` | 选中/强调/焦点 |
| `--accent-ink` | `#1B1D22` | 强调色上的文字 |
| `--accent-soft` | `#382925` | 选中底 |

全部五种 verdict、ok/warn/danger/info 的前景与背景、涨跌、热图、scrim/shadow 同步补齐；不得让深色继承浅色暖白 warning 背景。深色美股上涨用高可读绿、下跌用高可读红。现有 `[data-market="us"]` 位于主题规则之后会覆盖 `--up/--down`，必须调整级联或明确主题+市场组合，连同 CN/HK 原有反向语义一起保留，不新增市场业务。

对比度规则：正文/小字至少4.5:1，大字号至少3:1，焦点与关键非文字操作边界至少3:1；装饰分割线不要求3:1。实际证据 mark、文字按钮、banner、风险数值和反向主按钮必须单列检查。

扩展 `scripts/check_contrast.py`：

```text
--theme light   默认，与旧 parse_tokens/check 的调用保持兼容
--theme dark    合并第一个 :root 和指定 dark override；缺 override 时失败
--theme all     两主题都检查，逐主题打印结果，任一失败退出1
```

不得仅输出起点色板就声称合格；新增检查不删除旧32对或降低其阈值。保持旧测试所需的缺文件行为；本包验收命令所指文件必须存在，不以缺文件跳过当通过。对有透明度/混色的实际组件补浏览器 computed-style 验证，不能只查原始 token。

## 6. 主题状态与启动时序

### 6.1 状态规格

```ts
type ThemePreference = "system" | "light" | "dark";
type EffectiveTheme = "light" | "dark";
interface ThemeSnapshot {
  preference: ThemePreference;
  effective: EffectiveTheme;
  persistent: boolean;
}
function resolveTheme(preference: ThemePreference, systemDark: boolean): EffectiveTheme;
function initializeTheme(): () => void;
function getThemeSnapshot(): ThemeSnapshot;
function subscribeTheme(listener: () => void): () => void;
function setThemePreference(preference: ThemePreference): void;
function useTheme(): ThemeSnapshot & { setPreference: typeof setThemePreference };
```

位置：新 `src/theme/`。可分为 controller、hook、types 三个小模块。返回 snapshot 在没有变化时引用稳定，适配 `useSyncExternalStore` 或现有 Zustand；不要让每次 getSnapshot 创建新对象。对重复初始化、StrictMode、HMR 和清理写测试。函数不发 RPC，不抛 localStorage/matchMedia 异常到业务页面。

| 数据 | 精确约定 |
| --- | --- |
| 存储键 | `sentinel.ui.theme.v1` |
| 存储值 | 字符串 `system` / `light` / `dark`，不保存 JSON 和任何业务数据 |
| 默认 | 无值或非法值 → `system`；读失败 → 内存 `system` |
| 根属性 | `<html data-theme="light|dark" data-theme-preference="system|light|dark">` |
| 浏览器原生色彩 | 根节点 `color-scheme: light` 或 `dark` 与 effective 一致 |
| 系统监听 | `(prefers-color-scheme: dark)` change；只有 preference=system 才改变 effective |
| 持久化失败 | 当前窗口立即换主题，persistent=false；外观区显示“当前外观仅在本次使用中生效。” |
| 跨窗口 | storage 事件仅处理本键；key=null 的 clear 也回到 system；不写回触发循环 |

切到显式主题后系统变化不覆盖选择；切回 system 立即读取当前系统状态。系统监听只注册一份且可清理；不能每次渲染重建。写失败不能把主题弹回旧值，也不能用 Toast 不断刷错。

### 6.2 首屏初始化

新增很小的 `public/theme-init.js`，使用兼容现有构建目标的普通浏览器 JavaScript：读取本键、校验三种值、try/catch 获取系统偏好、同步设置根属性和 colorScheme。`index.html` head 中通过非 async、非 defer 的经典脚本加载，在应用渲染之前执行。先保证 tokens 与 html/body 背景在首屏加载；可将 tokens 的 CSS 入口移到 head link，避免同时重复加载同一份 CSS。

React controller 从相同存储规则和已初始化属性开始，不先硬设 light 再在 useEffect 修正。bootstrap 与 controller 若各保留了少量解析代码，必须通过同一组输入矩阵做一致性测试，防止两套算法漂移。若使用可复用共享实现同样允许，但不新增构建插件或运行时大依赖。

生产 `dist` 中 `/theme-init.js` 和样式 URL 必须可加载；在 build 后检查产物并用浏览器首次导航验证。`design/prototype/index.html`/gallery 也接入同一初始化规则或可测等价实现，file:// 原型仍可打开。

没有 matchMedia 或监听接口时安全退到 light/固定系统快照，不导致启动失败。本要求覆盖 WebView 文档首帧；操作系统创建原生窗口时的背景若仍闪白，应单独报告，不为此擅改 Rust 平台层，也不能声称已验证原生零闪烁。

### 6.3 设置区

在设置页标题之后、Jev 密钥区之前插入“外观”区，复用 `Section` 和 `SegmentedControl`。即使 settings RPC 失败或 loading，此区仍可独立使用。

文案全部放 `i18n/zh-CN/settings.ts` 的 appearance 命名空间：

| 键 | 文案 |
| --- | --- |
| title | 外观 |
| label | 主题 |
| system | 跟随系统 |
| light | 浅色 |
| dark | 深色 |
| hint | 仅调整界面外观，不影响投资逻辑与扫描设置。 |
| sessionOnly | 当前外观仅在本次使用中生效。 |

点选即时生效，无需保存按钮，不触发 settings.update、secrets 或引擎重建；Tab、方向键和 Space/Enter 沿用组件语义。无需顶栏额外主题开关。

## 7. 动画与抽屉生命周期

### 7.1 统一参数

| 场景 | 参数 | 行为 |
| --- | --- | --- |
| 导航 hover/选中、按钮 hover | 120ms ease | 背景/边框/文字颜色，无横向滑轨 |
| 页面进入 | 140ms，现有 ease | 仅 opacity；不整体上移8px，不在数据刷新时重播 |
| 抽屉进入 | 200ms `cubic-bezier(.2,.8,.2,1)` | opacity 0→1，translateX 12→0；不滑完整400px |
| 抽屉退出 | 160ms，相同 ease | opacity 1→0，translateX 0→12 |
| 遮罩 | 进入200ms/退出160ms | 与抽屉同周期 |
| 开关主题 | 立即 | 本轮不做全屏颜色渐变或径向动画 |
| reduced motion | 全部0ms | 保留完整状态更新、焦点和关闭完成回调 |

只动 transform/opacity，不逐帧动画布局宽度、阴影或模糊；不用新动画库、View Transitions 必需依赖、全局 `transition: all`、闪烁骨架、脉冲或持续旋转图标。除已有真实进度外，无永久动画任务。处理卡片暂不做延时退场，沿用现有乐观删除与失败回滚，避免动画与事务结果交织。

### 7.2 必须理解的现有卸载链

`TodayContent.close()` 立即清空 selected；`EvidenceDrawer` 在 decisionId=null 时直接返回 null；`PageFrame` 的 asideOpen=false 也会卸载整个 aside。**只修改 Drawer 内 CSS 或增加 onAnimationEnd 不会产生退出动画。** 扫描页的 `RunDetailDrawer` 也是共享消费者，必须同协议适配。

实现一个小型 presence helper，区分“用户想关闭”和“DOM 仍保留至退出完成”。可采用以下受约束接口：

```ts
type DrawerPhase = "closed" | "open" | "closing";
interface DrawerPresence {
  renderedId: string | null;
  phase: DrawerPhase;
  epoch: number;
  finishExit: (epoch: number) => void;
}
function useDrawerPresence(
  requestedId: string | null,
  options: { reducedMotion: boolean; exitMs: number },
): DrawerPresence;
```

`requestedId` 是业务选择；`renderedId` 在 closing 时保留原 id。helper 负责超时兜底与代次校验，不能持有 RPC、全局业务 store 或真实数据副本。`DrawerProps` 可向后兼容地增加可选 `phase` 和 `onExited`；默认现有调用行为保持，新增 callback 每轮退出最多一次。`PageFrame.asideOpen` 依赖 presence，而不是已经清空的 requestedId。

今日页既有 `setDrawerOpen` 也应反映实际 presence：closing 仍为 true，实际退出/路由卸载后才为 false；不改变 store 字段和公开接口。

扫描页不是 `EvidenceSession` 模式：`useScanRuns.close()` 会立即清空 detail/error/loading。必须在已授权的扫描页面/抽屉呈现层保留最后一份与 renderedId 匹配的 detail、error、loading 展示快照，closing 时只读显示，退出完成后释放。新 run 打开立刻清掉旧快照，避免新标题配旧内容；不改扫描 hook、不延迟其 abort、不允许 closing 快照触发批次重试。公共 presence helper 仍只管理 ID/阶段，展示数据由扫描适配层管理。保留数据、快速重开和焦点测试要同时覆盖证据抽屉与扫描详情抽屉。

状态转移：

1. closed + id=A → open，rendered=A；按原逻辑加载并聚焦标题。
2. open A + null → closing A；保留同一个 EvidenceSession 和已加载数据160ms，不重新请求 A。
3. closing 的当前 epoch 收到抽屉自身 transitionend → closed；没有事件时200ms兜底；过滤子元素冒泡、非 opacity/transform 事件。
4. closing A + id=A/B → 立即 open 新目标并更新 epoch；取消旧兜底，旧事件不能卸载新抽屉。B 未加载时显示 B 的骨架，不能显示带 B 标题的 A 原文。
5. reduced motion 为真 → 同轮完成逻辑关闭；不依赖必定不会触发的 transitionend，不等待200ms。退出中系统改成 reduce 也应完成。
6. 路由卸载 → 同步清理计时器/监听/焦点层，不等待动画；异步响应受现有 abort/active 保护。

closing 期间不接受重复业务提交，关闭回调幂等。overlay 的遮罩与焦点层保留到实际卸载；业务按钮禁用，关闭控件仍可作为焦点落点但重复调用无作用，不能让焦点进入背后。push 不新增陷阱。实际卸载后由一个协调点归还焦点；不要 helper、focus-layer 和页面三处分别抢焦点。

成功处理仍按业务期望去下一条标题或空状态标题；普通关闭回到原触发按钮；原触发已删除则去有效页面标题。快速打开 B 后不得被 A 的迟到 cleanup 抢走焦点。菜单/Modal 的 Esc 优先级、StrictMode 清理/重建、push 模式主区菜单均保持原行为。补丁若需修改公共 focus-layer，须运行其全部现有回归。

## 8. 测试矩阵

### 8.1 新逻辑的定向测试

名称可增加前缀，但交付报告必须逐项对应。

| 测试 | 输入 | 期望 |
| --- | --- | --- |
| theme_default_follows_system | 无存储；系统 dark/light | preference=system，effective对应系统 |
| theme_explicit_wins | 存储light，系统dark再变化 | effective始终light，未写回系统值 |
| theme_invalid_value | 空串、JSON、任意非法串 | 安全使用system，不崩溃 |
| theme_storage_read_write_denied | getter/setItem抛异常 | 可换主题；persistent=false；提示出现 |
| theme_storage_events | 本键dark/删除、clear、无关键 | 正确更新或忽略，无写循环 |
| theme_subscription_cleanup | 初始化→清理→StrictMode重建 | 单一活动监听；清理后无回调 |
| theme_snapshot_stable | 无状态变化重复get | 引用相同，无无限渲染 |
| theme_bootstrap_parity | 所有偏好×系统值×存储异常 | head脚本和controller解析一致 |
| appearance_independent_of_rpc | settings.get失败 | 外观区仍可点选，主题切换不新增RPC |
| drawer_retains_then_exits | 打开A→关闭；推进159/200ms | 159ms旧内容还在；无事件200ms后移除 |
| drawer_exit_callback_once | transitionend与timeout都到达 | 回调最多一次，无残留 |
| drawer_ignores_child_transition | 子控件发transitionend | 抽屉不提前卸载 |
| drawer_close_reopen_race | A关闭80ms后打开B | B保持打开，A迟到事件/响应不起作用 |
| drawer_reduced_motion_exit | reduce下关闭/中途改reduce | 无动画等待，正确归还焦点 |
| drawer_route_unmount_cleanup | closing时切路由 | 无timer/监听残留和已卸载更新 |
| drawer_action_error_preserved | act失败 | 不退出，保留数据/备注/错误，恢复按钮 |
| drawer_next_focus_after_success | act成功移除A | B标题或页面标题获得焦点，A不抢回 |

主题 controller 测试放 `src/theme/*.test.ts`；Appearance 测试放 settings；presence/公共焦点测试放 components/ui；证据与页面组合放原测试目录。用 fake timers 精确断言状态，不写真实 sleep，不给纯颜色赋值逐行镜像测试。

### 8.2 浏览器验证

新建 `e2e/ui-refresh/playwright.config.ts` 与 `theme.spec.ts`、`drawer.spec.ts`、`visual.spec.ts`、`prototype.spec.ts`。默认 headless、workers=1；监听仅 `127.0.0.1`，使用独立端口1481、strictPort=true、reuseExistingServer=false，不复用未知配置服务。需要 VITE_RPC=mock 时在配置中明确；使用 `e2e/browser.ts` 的现有浏览器发现逻辑，不另装浏览器。

固定 `use.timezoneId: "Asia/Shanghai"`，比较双方处于同一context/时区；原型硬编码上海时区，而React使用浏览器时区，未固定会导致相同数据时间不同。

旧 Today pixel/browser 用例依赖被忽略的 `/test-results/u02.html`，新worktree通常没有该文件。新增受版本控制的 `e2e/ui-refresh/today.html`，引入真实 `src/pages/today/dev-entry.tsx`、主题前置脚本和同一字体/样式；把需要运行的旧用例URL改到此入口，或在专项setup确定性生成兼容入口。不得依赖另一agent留下的临时文件。本包其它页面的测试入口也必须在干净checkout可生成或可直接访问。

视觉 fixture 复用契约的 mock 和 `src/pages/today/__fixtures__/inbox.json`；禁止更改 fixture 使截图好看。开发入口必须仍挂真实 React shell/路由/反馈组合。将 `src/pages/today/ApplicationComposition.spec.tsx` 的组合测试纳入验收，不能只测孤立 TodayPage。

注意 `composition.vitest.config.ts` 默认从历史提交读取 Application/AppShell/RouterView/OfflineBanner，必须设置 `U02_USE_CHECKOUT_APPLICATION=1` 才是在验证本次改动；不得把测试旧代码的通过结果记作新界面验证。

必需画面：

| 矩阵 | 数量/要求 |
| --- | --- |
| 6页×2主题×1280×820与1024×700 | 24张，真实组件，可访问，页面无水平溢出 |
| 今日证据×2主题×2尺寸 | 4张，push/overlay、底部操作均可用 |
| 今日pending/empty/scan_failed/drawer×2主题×2尺寸的React/原型对比 | 16组，实际差异比≤1%，相同字体、数据、主题、焦点与减少动态效果；已有画面可复用 |
| 全局组合：未配置、离线、扫描中、action失败、标题证据、无kill条件 | 双主题断言相应提示/按钮/原文，不要求为每个状态新增大图 |
| 宽屏1440×900、1199→1200断点切换 | 抽屉与主区只存在一份，不出现两个portal或两个遮罩 |
| 正常动态效果 | Chromium默认 no-preference；观察进入、退出中间态与完成态，不用截图禁动画代替 |
| 减少动态效果 | 动画/过渡均0ms，键盘与状态一致 |

不能把AI图片当像素基线。以修改后的可运行原型为对照，报告before/after/diff；不得把被测React自己的截图作为expected，也不得提高1%阈值或隐藏出错元素。先检查现有像素测试入口是否被默认配置收集，本包配置必须显式收集，不把 `pnpm test` 当成所有 `*.spec.tsx` 已运行。

首帧用存储预置和系统主题模拟，在应用入口脚本延迟时检查 head 初始化后的 root属性、背景和colorScheme；不是等待useEffect之后才截图。轻重两种偏好都测 reload，主题在路由切换和核心重启反馈时保持。

键盘：Tab/Shift+Tab陷阱、Esc只关顶层、push可离开、返回原触发、成功后下一条、菜单和Modal嵌套、关闭时连续按键、主题切换不重置输入备注。长公司名、长英文和200码点备注不越界；核心业务表格允许自己滚动容器，不允许整个app横向滚动。

### 8.3 原型与规范同步

更新原型同一批次的令牌和对应DOM，以及 `docs/03` 的主题、尺寸、内容顺序、动效章节；保留未改变的49个画面/状态与既有检查。不要继续写“原型只读”却偷偷改样式，也不要删除原型来避开比较。`docs/09` 添加本包实际可运行的专项命令。

## 9. 验收命令与证据

### 9.1 可复制命令

仓库根目录；必须先完成本包新增脚本/配置再运行相应新参数：

```bash
python3 scripts/check_docs.py --strict
python3 scripts/gen_wp_board.py --check
python3 scripts/check_proto.py
python3 scripts/check_platform_isolation.py
python3 scripts/check_contrast.py --tokens design/prototype/css/tokens.css --theme all
python3 scripts/check_contrast.py --tokens apps/desktop/src/styles/tokens.css --theme all
uv run --project core python -m pytest -q scripts/tests/test_check_contrast.py
```

从 `apps/desktop` 执行：

```bash
pnpm exec vitest run src/theme src/components/ui src/components/evidence src/pages/today src/pages/scan src/pages/settings src/components/feedback src/shell
U02_USE_CHECKOUT_APPLICATION=1 pnpm exec vitest run --config src/pages/today/composition.vitest.config.ts
pnpm lint
pnpm typecheck
pnpm build
pnpm exec playwright test -c e2e/ui-refresh/playwright.config.ts
```

最后回仓库根执行一次整体验证：

```bash
SENTINEL_ACCEPTANCE_MEMORY_SECRETS=1 scripts/check.sh --e2e
git diff --check
git diff --stat
```

若终端 PATH 缺 pnpm/node，定位本机已安装工具或桌面依赖运行时，记录绝对路径，不安装另一套版本以绕过问题。现有 `pnpm e2e` 负责真实核心回归，本包专项负责主题/动效/原型；二者都必需。所有独立真实核心e2e也必须带 `SENTINEL_ACCEPTANCE_MEMORY_SECRETS=1`，使用仓库已有内存密钥存储入口；仅设置离线模式和临时数据库不能阻止生产启动流程读取系统钥匙串。

预期：命令退出0、文档0错误0警告、两主题所有对比度达标、定向测试和真实核心e2e无失败；输出实际数量，不抄历史461或17就当本轮实测。新增逻辑先有失败证据，再运行通过；颜色/间距这类改动用视觉与对比度证据即可。

外部缺条件造成的既有skip逐项说明，不能新增skip/删断言让结果变绿。M-8本包不运行，不能阻止不依赖它的UI交付，也不能标为通过。

### 9.2 无屏幕干扰与证据目录

用户还要使用本机，默认只运行headless浏览器、离线核心和本地构建。不要打开可见Chrome/Tauri窗口、抢焦点、点击用户桌面、调整网络/系统外观、录制用户屏幕或读写真实钥匙串。浏览器 `colorScheme` 模拟足够进行后台主题验证；原生WKWebView视觉单列为待验，不冒充原生已过。

默认输出 `.dev-data/validation/ui-r01/<唯一运行目录>/`，保存：

- `environment.json`：HEAD、base SHA、dirty摘要、工具版本、headless、浏览器、视口、数据来源。
- `commands.json` 与日志：命令、退出码、耗时、pass/fail/skip计数。
- `screenshots/`：`<page>-<state>-<theme>-<width>x<height>.png`。
- `prototype-diff/`：预期、实际、diff和每组差异比例。
- `motion/`：三阶段观察的DOM/动画状态或测试输出；可用测试页面trace，不录用户桌面。
- `contrast.json`：主题、实际前背景色、比值与阈值。
- `result.json`：每条验收项pass/fail/not_run及理由。

证据留在ignored目录，状态文档写相对路径和摘要；公开Git不放真实数据、密钥或完整本机日志。结束关闭自己创建的进程和端口，不关闭用户原有服务。

## 10. 实施与提交顺序

一个工作包、一个分支，内部依次完成：

1. **基线**：记录HEAD/脏文件/现有检查；看两张参考图与真实页面。不要先重构文件夹。
2. **视觉**：令牌、今日卡片、证据顺序、共用控件和原型同步；先通过现有行为回归。
3. **主题**：前置初始化、controller、外观区、双主题对比度和六页浏览器检查。
4. **动效**：presence、所有共享抽屉消费者、焦点/StrictMode/快速开关回归。
5. **收口**：16组原型比对、完整门禁、报告、清理进程、本地小步提交。

建议提交 `feat(ui-r01): refine existing research views`、`feat(ui-r01): add persisted system-aware themes`、`fix(ui-r01): preserve drawer lifecycle and focus during exit`、`test(ui-r01): verify themes and document visual acceptance`。可合并合理的小步，不为凑提交数拆出不可运行状态。

只提交本包列明且实际修改的文件。实现者不自动push/开PR/merge，由主审复核后发布；用户若另行明确要求推送，先完成验收再只推指定分支。当前没有这种新增发布指令。

## 11. 完成报告模板

写入 `docs/wp/status/UI-R01.md`：

```text
状态：实现完成待主审 / 部分完成 / 阻塞
基线SHA、实现分支、最后代码提交SHA：
实际改动路径、增删行数、新增依赖数（应为0）：
视觉：今日与证据落地差异、六页主题覆盖、剩余不一致：
主题：默认/持久化/系统变化/首帧/存储异常结果：
动画：push/overlay/快速重开/reduced-motion/焦点结果：
测试：逐条命令、退出码、实际pass/fail/skip数和红绿证据：
视觉：24+4张必需画面路径、16组原型差异比例：
性能：前后JS/CSS/资源字节、是否新增运行时依赖、空闲是否仍有永久动画：
证据根目录与result.json：
范围外内容：无，或逐项说明：
原生GUI：NOT_RUN（若本轮未授权并实际执行）：
真实M-8：NOT_RUN，本包不改变原结论：
发布：仅本地提交，未推送/未合并，或后续用户明确授权的真实结果：
遗留问题与对应证据：
```

### 最终检查清单

- [ ] 现有六页、操作、真实状态和全部证据字段保留。
- [ ] 今日与证据阅读层级完成，1024px没有页面级横向溢出。
- [ ] 三种外观选择可持久化，系统跟随/异常/首帧均验证。
- [ ] 六页及全局反馈完整适配双主题；实际颜色可读。
- [ ] 抽屉退出真正发生，快速重开无旧事件误关，焦点行为正确。
- [ ] 减少动态效果不等待动画，备注和业务操作不因主题丢失。
- [ ] 原型、规范、16组比对和全部验收命令均同步通过。
- [ ] 无新增依赖、无后端/契约/平台层/真实数据修改。
- [ ] 报告、截图和日志可定位；本轮真实验证与未运行项明确分开。
- [ ] 本地提交可评审，用户桌面未被干扰，测试进程已清理。
