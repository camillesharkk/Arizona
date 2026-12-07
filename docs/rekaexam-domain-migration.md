# RekaExam 域名迁移运行手册

- 正式原点是 `https://www.rekaexam.com`。公开 canonical、Open Graph、站点地图、robots、邮件中的本站链接和支付返回采用此原点。正式构建以 `lib/site.ts` 的原点为准。
- Vercel 生产项目为 `sharkkk/arizona`，发布分支为 `main`。新裸域与两个旧主机使用 Vercel 的 308，保留首次请求的路径和查询参数。历史页面改名继续由站内路由处理。
- Paddle 使用 `https://arizona-lac.vercel.app/api/billing/webhook/`。这条生产入口独立于站点跳转。无签名 POST 返回 401 只证明路由可达并执行签名拒绝。真实通知需核对 Paddle 的最新尝试、交易对应的内部订单和权益，以及重复通知的幂等处理。
- Search Console 的旧网域资源迁移已提交，新站地图已提交。已发现、已收录与 Google 选定 canonical 分开记录。Google 建议分别检查每个已验证的旧主机变体。若旧 HTTPS www URL 前缀尚无迁移记录，先确认所有者权限和工具状态，再单独提交。保留已经进行的旧网域申请。[Google 迁移指引](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes) · [地址更改工具](https://support.google.com/webmasters/answer/9370220)
- GA4 延用资源 `552874520`、数据流 `15724609799` 和衡量 ID `G-MMGS4LJQQ4`。线上验收用少量带 `migration_check` 和现有内部流量标记的浏览器访问。分开记录脚本加载、collect HTTP 回执、DebugView 或 Data API 中的服务端事件。若验证出一次 SPA 导航产生双 page_view，检查现有数据流的历史记录自动浏览量设置，同时保留其他增强衡量项。[Google Analytics 页面浏览](https://developers.google.com/analytics/devguides/collection/ga4/views)
- 历史运营报告保留原 GSC 口径，新旧资源在迁移期分别读数。若之后切换 GA4 与 GSC 关联或日报来源，先保留旧范围的查询基线并记录生效日期。旧物业关联状态须单独读取。延续现有 GA4、PostHog 和 Clarity 配置及数据。
- 邮件验证和重置页使用 `no-referrer`，相关统计与发送属性屏蔽认证参数。服务器按协议、主机和端口检查同源，站内续接路径由认证校验处理。浏览器存储和会话按主机隔离。跨主机需要在新站重新登录，用户账户在服务端的资料与权益按原账号查验。

## 发布验收

1. 对照 GitHub `main`、Vercel 部署状态与正式域名响应，记录 SHA 和部署链接。
2. 解析完整 sitemap，逐个核对唯一自指 canonical、索引规则、OG、JSON-LD 与绝对链接。复测 New York Practice 和曾改名的旧路径。首页探针须在带查询参数的请求上正常返回国家首页。
3. 运行 `node scripts/migration-boundaries-verify.mjs`、`npm run analytics:verify`、`npm run auth:verify`、`npm run session:verify`、`npm run paddle:verify`、`npm run lifetime:verify`、`npm run commerce:verify` 和 `npm run build`。将 `OPS_VERIFY_HOME_BASE` 指向已运行的本地或生产站并执行 `npm run operations:verify`，同时检查首页探针的 HTTP 行为。
4. 生产匿名验证 Quick 10、错题保存和移动端按钮。账户、邮件及付款用授权测试账号和隔离环境完成。真实付款、真实收件及生产通知按各自证据标注。
5. 支付时序使用 `checkout_timing`。对照点击至订单返回、订单返回至 SDK 就绪、SDK 就绪至 `checkout.loaded`。首次和重开需要记录是否有 SDK 预热、是否复用报价及数据来自生产还是夹具。

## 建议观察

- **7 天**：抽查旧 URL 是否仍为 308，新 sitemap 抓取错误、Google 选定 canonical、GA4 新主机浏览和首条真实 Paddle 通知。
- **14 天**：对比新旧 GSC 资源的展示、点击、索引和访问来源。检查真实结账等待分布、首次和重开，以及浏览器到后台的数据差异。
- **30 天**：复核仍有记录的旧地址、外链与报告关联。旧域名和永久跳转至少保留至 2027-12-07。若届时仍有外链或流量，继续保留。[Google 迁移指引](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes)

