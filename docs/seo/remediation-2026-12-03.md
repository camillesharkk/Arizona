# Notary Exam Prep · 2026-12-03 整改

正式域名为 [arizonanotaryprep.com](https://arizonanotaryprep.com/)。仓库为 `camillesharkk/Arizona`，生产项目为 `sharkkk/arizona`。实施前远端 main 与 [Vercel 基线部署](https://vercel.com/sharkkk/arizona/4Fnp1vdY8WbYkEdVJ6EBMFHNBaGV) 对应 `dce8ad211e36535c8cdb8fd70e3ded77c561cfac`。下表使用 2026 年 12 月 3 日的站长检查编号。基线使用当时正式站原始 HTML，普通链接统计排除 `noscript` 和模板。

| 编号 | 基线与问题 | 行动和验收 |
| --- | --- | --- |
| 1 | 首页 H1 是口号 | 首页改成 Notary Practice Tests by State，口号保留为说明。验原始 HTML、标题和描述。 |
| 2 | 申请、考试、法规及资源曾混用模板 | 检查各州核心路由职责。Colorado 应用卡列官方提交材料及证书示例，考试页单独说明州考试。Montana 保留独立申请和考试页。 |
| 3 | 历史有 38 组重复正文，地图外有重复及格入口 | [历史重复组](historical-duplicate-disposition.csv) 复核原 URL、保留或合并目标。有效及格页与州考试指南按任务区分。 |
| 4 | 文章与重复词需人工审读 | [349 篇文章台账](article-editorial-audit-2026-12-03.csv) 逐篇记录开头发现和检查深度。全文、全部陈述和全部链接的逐条人工比对仍有缺口。 |
| 5 | 有多个 URL 共用查询的历史线索 | [URL 意图台账](url-intent-map.csv) 含正文意图、主落地页、索引、跳转和可关联的美国 GSC 页面汇总。查询×页面明细和可靠美国月搜索量仍未取得。 |
| 6 | `/arizona/` 与所指地址使用同一个页面实现 | `/arizona/` 308 到 `/arizona-notary-exam/`，核对深路径与参数。平台 HTTP 升级与 www 规范策略另量测。 |
| 7 | 旧州模板出现正文重合 | 现有共享申请、考试、法规和资源职责拆分。精确检测排除导航、页脚和共用学习 CTA。近似结果逐对记录，州定价含本州免费题量、练习入口和购买来源，共用 Pro 条款。 |
| 8 | 社区抓取曾只有加载提示 | `/community-insights/` 及第 3 页的原始 HTML 有公开条目。检查按当前可见性查询的服务端渲染，未通过修改真实帖子测试缓存失效。 |
| 9 | 州考试参数、政策和外链须重核 | [28 州官方资料](official-facts-2026-12-03.md) 和 Texas 语义回读。修正 LA、AZ、NJ、CO、MT、OR 等公开指引，未确定的官方题数、时长和办事条件保留明确缺口。 |
| 10 | 价格以前通过抽查 | 复核首页和 `/pricing/` 的标准价、新用户适用条件和 Lifetime 条款。以公开价格和链接为边界。 |
| 11 | 4.6/5 无样本，累计宣传数字无口径 | 移除整体星级、六年、每州 200+、100+、3,000+ 与笼统版本标签。现有个别评论保留原分。Seattle 导入暂停。 |
| 12 | 州 FAQ 需覆盖真实任务 | 用官方证据完善 Arizona 考试、Colorado 办理和 Louisiana 及格等问题。缺可用客服记录和对应的逐页查询明细。 |
| 13 | 固定美国地区搜索与盲评缺失 | 后续使用文末独立评审模板。当前无经验证的美国设备和地理环境、无独立评审参与结果。 |
| 14 | CTA 需与落地任务对应 | 申请引至官方流程，考试引至练习，题库保留免登录样题和解释。文章直接入口用既有全量矩阵检查。 |
| 15 | 可用州仅由交互组件或 noscript 提供 | 首页服务端渲染 28 州目录，同页保留选州器。核对实际可点和有意义的锚文本。 |
| 16 | 访客流程曾抽查通过，登录与额度边界不全 | 游客继续能打开 Quick 10。快照和测试账户边界分开记录。真实付费权益、邮件和真实付款在本轮范围外。 |
| 17 | Wyoming 刷新后历史判定与解释丢失 | Quick 10 通过有效会话重读已答反馈。用第一题答错、第二题作答、刷新、回前题的浏览器回归核验。 |
| 18 | 首页残留拟用品牌及缺依据的宣传 | 首页和相关公开 metadata、manifest 统一为 Notary Exam Prep，功能介绍以州练习、规则出处和错题回顾为主。 |
| 19 | 题库请求中闪空 | 区分加载、有结果、成功但为空和请求错误。筛选变更取消旧请求，重试保留筛选。四州通过慢请求及注入 503 测试。 |
| 20 | 需验证英文正文 | 用索引页主区查汉字、占位文本和内部备注信号。Wisconsin 的 “internal note to a manager” 是题目场景中的报告方式，正常显示。 |
| 21 | 头像与点评授权不能推断 | 关联迁移记录中站长确认的授权，保留原有 7 条公开精选的头像。暂停有明确 Washington 产品疑问的记录。 |
| 22 | 320px FAQ 独行且历史画布非纯白 | 320px 双列导航，FAQ 标题自然换行。320、375、390、768、1440px 实测无整页横溢，画布为纯白。 |
| 23 | 键盘、焦点及辅助技术覆盖不全 | 核对原生链接、FAQ 键盘开合、焦点线、题库错误 Retry 可达。真实 Safari 和屏幕阅读器检查仍开着。 |
| 24 | 历史有重复 title/description 和非自指 Arizona 别名 | 检查 sitemap 每一条的单 H1、自指 canonical、标题、描述、robots 和 JSON-LD 可解析性。 |
| 25 | 普通 HTML 链路基线有 442 条 sitemap URL 不可从首页达到 | 首页增州目录，对 sitemap 各地址记录最短链接路线和来源。 |
| 26 | 起点 sitemap 648 条，其中 307 条没有 lastmod | 只映射正文内容改动、文章日期和能核对的发布记录。未确认的日期逐 URL 记录，避免使用构建时钟。 |
| 27 | Search Console 需要区分实时测试和当前索引 | 上一轮系统已读 sitemap。复核 Colorado 申请/考试和纽约、Texas 题库的可用证据，待 Google 自行重抓及决定 canonical。 |
| 28 | Bing 已有 sitemap 接收记录，尚无 IndexNow 工作流 | 保留正常 sitemap 提交，配置独立生产 IndexNow 验证值，按已部署的变化 URL 增量提交及记录状态。 |

## 宣传数字和授权依据

- 迁移 024 记录了站长确认的八条导入许可。原始八条 34 星，均值 4.25，日期未知。这个均值的样本定义是选中导入的八条。暂停的 Washington 评价原文、原分和导入记录仍可审计，恢复前需要原产品、当时版本、来源与州名对应证据。
- 4.6 缺全体样本数、总分、来源、纳入标准和统计起止日。累计帮助人数缺去重定义、记录和区间。收集指南数量缺材料目录、统计和日期。团队年限缺起止及活动记录。各州题量以该州实际发布数据为准。保留站内真实提交评价的动态公开计数。
- [评价迁移手册](../website-review-migration.md) 记录了作者主动提交、公开同意、头像来源和后台操作边界。

## 日常复查

正式 GSC 域属性的 Web 基线窗口为 2026-09-04 至 2026-12-01。美国过滤后共 2,319 次展示、10 次点击、CTR 0.4%。同一窗口全球共 2,580 次展示、10 次点击。美国导出有 177 个页面行和 413 个查询行，分别聚合。在台账只加入能对应地址的点击和展示。

1. 以正式版本部署日为第 0 天。第 7 天和第 28 天各保存一份只读快照，比较发布前相同长度的完整日期段。数据最终日延迟时保留窗口和提取时间。
2. 执行 `python scripts/seo-crawl.py https://arizonanotaryprep.com .tools/seo-runtime.json`，再执行 `python scripts/seo-report.py .tools/seo-runtime.json .tools/seo-report --baseline .tools/previous-runtime.json`。依赖 Python requests、BeautifulSoup 和 lxml。保存历史和当前 sitemap、状态、canonical、重定向和 BFS 结果。原始 HTML 抽样及账户资料保存在报告目录之外。
3. 用 [GSC 正式域名属性](https://search.google.com/search-console?resource_id=sc-domain%3Aarizonanotaryprep.com) 的网址检查查看上次抓取、Google 选择 canonical 和收藏的实时测试。对新增及重写的关键 URL 记录检查结果和日期。用「效果」选择 Web、美国、相同完整日期，导出查询与着陆页点击、展示、CTR。逐路由关联时保留实际查询×页面组合。Google 展示与美国全市场月搜索量有不同口径。
4. 在 GA4 现有正式属性对照同一窗口的着陆页、公开练习开始与现有完成、登录、升级事件。记录事件定义、过滤和渠道，区分事件相关性、真实新增与付费结果。
5. 在 [Bing Sitemap](https://www.bing.com/webmasters/sitemaps?siteUrl=https://arizonanotaryprep.com/) 回读最后读取和处理。IndexNow 的 200 表示收到提交，202 表示收到且 key 核验待完成。继续从索引工具读取抓取和入库状态。

## IndexNow 增量操作

- Vercel `sharkkk/arizona` 的 Production 作用域配置独立 `INDEXNOW_KEY`。从安全配置取得 32 位十六进制值供本机命令使用。保管路径和访问按现有配置授权。仅对应的同域根路径返回校验文件。
- 生产回归后，执行 SEO 报告脚本的 `--baseline`、`--manifest` 与 `--release`，人工核对自动差异只含实质公开变动、有效重定向及真实删除 URL。备选：提供有完整发布 SHA 和 `urls` 数组的 JSON。生产基线要和发布后快照用相同提取规则。
- 执行 `node scripts/seo-indexnow.mjs <manifest.json> <receipts.jsonl>`。同一发布使用同一份清单和回执。单次只通知生产主域，每批 250 条，已接受批次跳过。网络错误、5xx 和 429 有限重试，异常按回执追踪。保存公开 URL 清单以及 SHA、批哈希、时间和 HTTP 状态。回执不包含 key 或完整请求体。参照 [IndexNow 协议](https://www.indexnow.org/documentation)。

## 独立复审任务

用匿名顺序呈现截取自各站的同一任务页面，隐藏品牌与可识别导航、域名和图片。邀请有同州需求的独立评审者，在其真实浏览器记录地区、语言、设备和日期。分别完成三个任务：找到第一任申请入口、分辨官方考试和模拟参数、还原一道错题的规则及来源。每项记录是否完成、耗时、找到的依据、遇到的歧义和 1–5 分信心。真实美国搜索样本单独保存查询、地区固定方式、设备与时间。当前未收到符合条件的样本。
