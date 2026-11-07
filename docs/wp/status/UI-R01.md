# UI-R01 完成报告

- 状态：实现完成，本地主审与独立代码复核通过，待发布；2026-11-07。
- 分支：`codex/ui-r01-refresh`。
- 基线：`5f9b11867582133b64bba193fb7382d5c6d12042`。
- 代码提交：本报告与UI实现同一提交，执行 `git log -1 --oneline -- docs/wp/status/UI-R01.md` 获取准确SHA。
- 合同：[UI-R01](../batches/UI-R01-visual-refresh.md)，范围裁定：[UI-R01修订](../cr/UI-R01-design-refresh.md)。

## 1. 实际完成内容

保留六页、68px窄导航、400px证据抽屉与1200px模式断点；精修导航选中、卡片层级与主次按钮，引用区采用同主题次级表面。证据区靠前展示投资逻辑，保留披露元数据、原文定位、五项概率、真实引擎信息和全部动作。应用内品牌使用已生成图标的两个64px版本，未改变系统应用图标。

设置页新增独立外观区：跟随系统/浅色/深色，键 `sentinel.ui.theme.v1`。在HTML主入口之前初始化主题并加载令牌；系统变化、storage事件、存储失败、重复初始化和首帧与controller一致性有回归。存储失败时本次选择仍生效，重新初始化不丢失会话选择；切换外观不重挂业务页面，不修改后端设置。

抽屉增加presence、代次校验、退出保留、动画结束与200ms兜底；减少动态效果时即时完成。今日证据保留同一session，扫描详情在呈现层保留只读快照，不改变扫描hook的abort。正常关闭返回触发控件，成功处理转移到下一条；快速重开和跨断点重挂载不会把旧入口留作新焦点目标。

处理失败时Toast移动到清单一侧，避免挡住抽屉底部重试按钮；错误、备注和回滚都保留。配置提醒由外壳context协调，独立今日页仍有自己的引导。

六页、输入/菜单/Modal/Toast/启动错误/风险图均使用两主题令牌。夜间热图正负混色调暗，并在浏览器逐格验证数字对比度。未新增前端依赖、未修改RPC/数据库/核心服务/Rust/平台或锁文件。

## 2. 真实验证结果

| 检查 | 结果 | 证据 |
| --- | --- | --- |
| `SENTINEL_ACCEPTANCE_MEMORY_SECRETS=1 scripts/check.sh --e2e` | **17通过 / 0失败 / 0跳过** | `.dev-data/validation/ui-r01/full-gate-final.log` |
| 前端Vitest | **488 passed** | 同上；含所有现有组件/页面及新增主题、presence回归 |
| 当前checkout组合测试 | **2 passed** | `.dev-data/validation/ui-r01/composition-final.log`；`U02_USE_CHECKOUT_APPLICATION=1` |
| UI专项Playwright（含旧Today browser/pixel） | **74 passed / 0 failed / 0 skipped / 0 flaky** | `.dev-data/validation/ui-r01/browser-delivery.log`、`current/browser-results.json` |
| 真实核心e2e | **10 passed** | 全量门禁日志；临时数据与内存密钥 |
| 核心pytest | **2800 passed / 2 expected skipped** | 全量门禁日志；既有外部条件skip，UI不代替真实闸门 |
| 脚本pytest | **329 passed / 4393 subtests passed** | 全量门禁日志 |
| 两套CSS令牌×两主题 | **128对全部达标** | `current/contrast.json`；未删除原32对检查 |
| React/独立原型比对 | **16组通过** | `current/prototype-comparison.json`；最大原始差异0.88034%，阈值1% |
| 原型静态/语义回归 | **49状态，0问题** | `python3 scripts/check_proto.py` |
| 严格文档、看板、平台隔离、diff空白 | 全部通过 | 文档0错误0警告、看板最新、平台隔离通过 |
| frontend build、lint、typecheck | 全部退出0 | `build-final.log`及完整门禁日志 |

新逻辑测试最初暴露缺失模块，后续行为回归抓出hook顺序、关闭生命周期、旧焦点入口、存储失败和错误Toast遮挡问题。初始缺模块输出属于未实现证据，不冒充实际断言红灯。最终用真实浏览器验证正常动画中间态、退出完成、焦点与快速重开；未以减少动态效果截图替代动效检查。

## 3. 截图和证据

证据根目录：`.dev-data/validation/ui-r01/current/`。包含 `environment.json`、`commands.json`、`result.json`、浏览器JSON/trace、`contrast.json`、`prototype-comparison.json`、`bundle-size.json`。日志在父目录。

六页×2主题×2尺寸的24张画面、证据抽屉4张，加旧Today四状态×两尺寸8张，共36张截图保存在 `current/screenshots/`。代表画面：

- `today-evidence-light-1280x820.png`。
- `today-evidence-dark-1280x820.png`。
- `today-evidence-light-1024x700.png`。
- `today-evidence-dark-1024x700.png`。
- `settings-default-dark-1280x820.png`。
- `risk-default-dark-1280x820.png`。

原型预期图和实际图在 `current/prototype-diff/`；预期图来自独立原型，不来自被测React本身。两个主题分别固定上海时区、字体和减少动态效果；原型仍保留完整49状态。

## 4. 性能和边界

同一依赖环境构建基线与改版，按本地文件字节计算：

| 产物 | 基线 | 改版 | 差值 |
| --- | --- | --- | --- |
| JS（含前置脚本） | 413009 B | 425090 B | +12081 B |
| CSS | 43874 B | 47187 B | +3313 B |
| 外部PNG | 0 B | 4322 B | +4322 B；另一个小图由Vite内联入JS |

无新增组件、字体或动画库；没有装饰性永久循环动画。原有行情/风险计算与数值格式未改。构建对照源码仅临时放在ignored验证目录，不改主源码或依赖。

本轮使用headless Chromium，全程未打开可见应用、抢焦点、切系统主题、断网或读写真实钥匙串。原生WKWebView显示、系统窗口首帧以及真实系统Keychain本轮为 **NOT_RUN**。外部M-8、NOUL等价和正式人工标注保持原结论，本包未发Jev/SEC真实请求。UI完成不能写成这些验收也完成。

## 5. 范围调整与发布

新增 `app/Application.tsx` 的主题初始化、`shell/configuration-notice.ts` 的展示协调与 `styles/tokens.test.ts` 的已批准时长同步；合同白名单已记录。这些均是前端呈现/启动职责，无业务契约变更。

抽屉采用CSS keyframe的 `animationend` 加超时，而非依赖 `transitionend`；保持合同规定的200ms进入、160ms退出、同DOM保留、子事件过滤、幂等和减少动态效果行为，并通过测试。独立review发现的两处焦点/主题问题以及断点焦点问题均已修复和回归。

仅本地提交，未推送、未开PR、未合并main。前序README修改保持独立未提交，不夹带到本包代码提交。
