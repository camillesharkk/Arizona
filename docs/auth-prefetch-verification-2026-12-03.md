# 登录与注册入口预取验收｜2026-12-03

基线为 GitHub `main` 的 `c7dd7f4c8c4048152d6ef0c8cd34bc1e909d68eb`，对应生产部署 `dpl_CVQnzo4uTHAMV4sMJYSvSmt1oNXt`。本地以 Next.js 15.5.24 的 `next start` 测量基线和候选版本。浏览器使用独立 Edge 上下文，记录 CDP initiator、RSC 标记和 `Next-Router-Prefetch`。依次观察打开、静置、滚动、悬停、聚焦、主动导航和返回。没有使用开发模式双执行作为证据。基线观测到的请求由 Next 客户端脚本发起。

## 入口与改动

- `Chrome.tsx` 的公共页头和 `StudyWorkspace.tsx` 的移动学习顶栏。桌面侧栏（含错题、收藏、账号）已有 `prefetch={false}`。
- `AuthForm.tsx` 的登录→注册和注册→登录。密码找回／重设入口按原行为运行。
- `ExamRunner.tsx` 结果页的游客 Daily Study→登录。登录后的 Daily Study 保持 Next 默认行为。
- `AccountInvite.tsx` 结果页的创建账号与登录入口（带场次回跳）。登录邀请在首版候选上复测时出现 1 次无人操作预取，随后加入修复。入口的可见时机使该请求在最初基线未出现。
- 同时检查了仪表盘、账号／头像、题库 CTA、Tutor、社区、支付入口、邮箱验证页、服务端 redirect 和显式预取。未观测或未纳入本地测量的入口保留原属性。代码检索未发现项目自有的 `router.prefetch` 或 Speculation Rules。

改动仅为七处 Link 属性。URL、`next`、可访问名称、样式和点击行为沿用原逻辑。登录和邮箱验证仍通过现有流程校验同源回跳。 [Next.js 15 Link](https://nextjs.org/docs/15/app/api-reference/components/link#prefetch)

## 前后请求记录

| 原页面与认证入口 | 改前 RSC 预取 | 改后 RSC 预取 | 最终主动导航 RSC |
|---|---:|---:|---:|
| 全国首页页头登录 | 1 | 0 | 1 |
| Arkansas 练习移动顶栏登录 | 1 | 0 | 1 |
| 登录页 Create account | 1 | 0 | 1 |
| 注册页 Already have an account? | 1 | 0 | 1 |
| Arkansas 游客结果页 Daily Study | 1 | 0 | 1 |
| Arkansas 游客结果页 Create Free Account | 1 | 0 | 1 |
| Arkansas 游客结果页 Sign in to save this practice | 原基线 0，首版候选捕获 1 | 0 | 1 |
| Arkansas 公开州首页、练习桌面侧栏登录 | 各 0 | 各 0 | 各 1 |

预取和主动导航分别计数。登录和注册互链测试中的直接打开各产生 1 次预期的 HTML 请求。活动来源以客户端脚本、请求头和操作阶段确定，路由后缀本身不能证明预取。单入口次数只适用于本地样本。

最终生产构建通过编译与类型检查。Edge 实测键盘 Enter、桌面鼠标、移动触摸与浏览器返回。使用既有种子 Pro 测试账号完成实际本地登录请求，恰好 1 次登录 POST。回到 Arkansas 原练习场次，保留 10 道答题记录和错题，刷新后同一场次仍只计一次。桌面显示账号入口，移动账号菜单显示 Pro。同源回跳守卫接受原州路径和参数，拒绝外站及协议相对 URL。

390px Arkansas 注册验收复用现有浏览器脚本，按当前结果页文案定位入口。检测到 1 次注册 POST。邮件传输由只允许 `example.invalid` 的本机测试桩承接。实际应用验证链接在新标签页建立会话，回到原错题场次，显示 0/10，保留 10 条作答且刷新不重复记分。生产邮件投递和第三方统计入库待观察。

未选择修改旧验收脚本。现有 `auth-entry-verify.mjs` 的 React 测试桩缺少 `createContext`，`guest-browser-storage-verify.mjs` 的旧 AZ fixture 缺少预期导入记录，两项在原始提交与候选均报同样错误。`npm run auth:verify` 和 `guest-progress-verify.mjs` 通过。浏览器验收覆盖当前实际入口。

## 生产观察与回滚

部署后，在相同项目、同为 Production、相同星期和上海时间段比对每小时 `/login/`、`/login.rsc`、`/register/`、`/register.rsc` 的请求与状态分布，记录样本量、发布时间和异常测试流量。另在 Vercel Usage 固定项目和等长窗口，记录 Active CPU 增量、调用量、窗口及数据延迟，和团队聚合分开。只有路由函数指标可用时才进一步归因。历史诊断中的 58.3% 是单小时 CDN 请求构成。

回滚采用正常的单提交 revert 并等待 Git 集成部署。需要紧急恢复时，按既有 Vercel 回滚流程恢复上一 Ready 生产部署，并随后同步 GitHub main。
