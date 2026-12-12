# 运行与验收记录

2026-12-12 在 macOS、Node.js 23.7、Chrome 和 Playwright 下测试。构建命令为 `npm run build`，测试命令为 `PW_CHANNEL=chrome SCREENSHOTS=1 npm test`。本轮 9 项通过，用时 27.0 秒。静态类型检查与 Vite 生产构建通过。

| 测试路径 | 结果 |
| --- | --- |
| WebGL 角色加载、鼠标点电脑、专注、换装、布置、新建书脊、390 × 844 竖屏 | 通过，检查页面错误和控制台错误 |
| 四层条目、章节完成、科目关联、KaTeX、代码块、搜索、立即刷新 | 通过 |
| 正向计时、暂停后刷新、继续、手动结束 | 通过 |
| 通过模拟时间跨过截止点，自动休息、结算时长和记录去重 | 通过 |
| 任务勾选、收藏搭配、移除家具、场景及黑白模式恢复 | 通过 |
| 只读链接展示允许公开的作品，排除私密草稿 | 通过 |
| 内置音频控制、混音、导入和移除本地文件 | 通过，未对音频做听感评测 |
| 同一浏览器的两个标签页加入、学习状态、共享计时与离开 | 通过 |
| 本地 JSON 导出、删除条目、覆盖恢复 | 通过 |

第一项打开真实 WebGL 画面。另外八项主动禁用 WebGL，验证二维退化路径。实景测试产生的六张截图见 [screenshots](screenshots/)。另外核对了 VRM 模型的 CC0 元数据，运行 npm audit 时报告 0 个已知漏洞。构建有包体积提示，主入口包含三维引擎。

### 尚未通过或未验证

- 额外尝试 PeerJS 在两个浏览器上下文之间同步，信令可交换，但本机测试没有建立稳定数据通道。该尝试未计入九项通过的测试。连接失败会显示提示，可改用同机双标签页模式。尚未在两台不同网络的真机上验收。
- 未覆盖 Safari、Firefox、真实手机 GPU、极大存档及长时间功耗。移动端截图为桌面 Chrome 的窄视口。书桌动作是骨骼姿态动画，没有手指接触物理模拟。

### 线上复验

[GitHub Pages 部署](https://github.com/redyellowgreenred/liyandandan-home/actions/runs/48988774771)成功后，在 2026-12-12 对[公开网址](https://redyellowgreenred.github.io/liyandandan-home/)重新执行了上述九项测试。首页 HTTP 200，9 项通过，用时 28.4 秒。测试使用临时的浏览器上下文，未向产品添加预设学习数据。

```bash
BASE_URL=https://redyellowgreenred.github.io/liyandandan-home/ PW_CHANNEL=chrome npm test
```
