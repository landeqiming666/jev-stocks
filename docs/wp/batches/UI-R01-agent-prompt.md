# 交给 GPT 6.1 sol 的 UI-R01 启动提示词

下面内容可以直接交给执行 agent。详细合同与视觉材料必须一并可访问；不要只交两张效果图。

```text
你是 Thesis Sentinel（投资逻辑哨兵）的前端实现工程师。现在执行 UI-R01：在已有应用基础上精修今日页与证据抽屉、实现完整夜间模式，并补齐抽屉开关动效。用户已确认视觉方向，要求控制工程量、复用现有组件。请直接实施并完成验收与本地提交，不要停在计划或再次生成效果图。

本机交接仓库：
/Users/lijiaxuan/.codex/worktrees/mac-native-recheck/JEV Stocks

优先读取：
1. 仓库适用的 AGENTS.md 和知识库相关方案。
2. docs/wp/batches/UI-R01-visual-refresh.md（完整执行合同）。
3. docs/wp/cr/UI-R01-design-refresh.md（已批准的有限修订）。
4. design/ui-refresh-20261107/README.md，并实际打开同目录两张 today-evidence-light.png / today-evidence-dark.png。
5. 工作包列明的现有组件和规范，不要无差别通读全仓库。

先核对 git status、HEAD 和完整MVP集成。交接基线是5f9b11867582133b64bba193fb7382d5c6d12042，包含4f9e9d4a50d8f159f304c38d991e9dc109f1168e；main可能落后，不要从旧main重做。可在完整且安全的现有checkout上使用codex/ui-r01-refresh分支；如用新worktree，显式带上交接材料。当前未提交README/品牌/UI效果图属于前序工作，先记录并保留，不整包夹带提交。用户或其他agent的新改动不能覆盖。

执行重点：
- 保留六页、68px窄导航、56px顶栏、400px抽屉及1200px断点。
- 今日页和证据抽屉主要通过现有CSS及少量JSX调整实现，不换框架、不加组件库、不改RPC或数据库。
- 三种主题为system/light/dark；本地键sentinel.ui.theme.v1。设置页新增独立外观区，系统跟随、持久化失败、首屏初始化全部按合同实现。
- 六页、菜单、提示、表单和风险图表必须全部适配，不能只做首页暗色。
- 抽屉关闭有三层提前卸载问题：TodayContent、EvidenceDrawer、PageFrame。按合同做presence和代次保护，覆盖扫描页共享消费者，不能只加CSS。
- 不把AI图片中的错字、替换图标、三条概率或设计预览中的JEVDB状态写死到产品。五项概率、原文高亮、真实引擎和所有错误状态保留。
- 旧原型“只读”在本次CR白名单内已获修订许可。同步原型与规范，保留<=1%的真实原型比对，不能删测试或提高阈值。

按视觉→主题→动效→完整回归顺序推进，新状态逻辑先写能验证行为的测试。完整执行工作包第9节命令；专项headless主题/动效/像素对比和原有真实核心e2e都要运行。组合测试设置U02_USE_CHECKOUT_APPLICATION=1，真实核心e2e设置SENTINEL_ACCEPTANCE_MEMORY_SECRETS=1。报告本轮实际结果，不复制历史pass数字。

用户正在使用电脑：默认全部后台/headless执行；不要启动可见应用、抢焦点、切系统主题、录制用户桌面、断网或读写真实钥匙串。无需真实Jev/SEC调用和费用，也不要把M-8阻塞扩展成UI无法开发。原生GUI没测就写NOT_RUN。

在白名单范围内自行解决实现细节；只有涉及新依赖、契约/平台层、范围外业务或无法安全分离他人修改时才报告具体阻塞，继续完成不受影响的部分。

结束前写docs/wp/status/UI-R01.md、保存截图和证据、清理自己启动的进程、本地提交。不要自动push、开PR、合并main或强推，交给主审检查后发布。

最终汇报：具体完成内容、前后浅色/夜间截图路径、实际测试结果、未验证项、分支与提交SHA、范围和依赖变更。所有条目核验后才写“实现完成待主审”。
```
