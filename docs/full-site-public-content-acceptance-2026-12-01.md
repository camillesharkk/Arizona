# Notary Exam Prep 全站逐页验收

验收日期为 2026-12-01（Asia/Shanghai）。五州独立检查点为 98d0ff63e1319852dae4f8ed5044649a3300dfe2。全站扩展位于同一工作树。

## 证据范围

- 本地使用 Next.js 生产构建、隔离文件存储、Edge 和测试账户。
- 本地模拟 Preview 时，New York 的 /preview/ 题库和学习卡返回 noindex, nofollow，Missouri 公共题库返回 noindex, follow。该测试使用应用配置。
- Vercel 托管 Preview 部署请求返回 fetch failed。未创建托管访问地址，平台附加响应头和访问保护未验收。
- 正式证据来自附件的 2026-11-30 至 2026-12-01 只读快照，以及本轮正式 sitemap 回读。GitHub 基线 0cf3db9 的 Vercel 检查状态为 success，实际生产运行 SHA 未独立证实。本次未发布生产，发布后回读和 GSC 检查未执行。

## 分组结果

- A 类 5 页保留已通过的五州样题，复测 HTML、元数据与数据边界。[五州检查点记录](five-state-question-samples-2026-12-01.md)
- B 类 21 个州题库各 5 道已审核免费样题。Arizona 10 个专题新增官方规则摘要和共 17 道已审核免费样题。Copy Certification 为 3 段规则、3 条 Arizona 官方来源、0 道样题。Electronic & RON 为 1 道免费样题。
- C 类 29 页旧快照主要呈现卡正面和操作控件。当前每页含 2 张完整公开示例，合计 58 张。六种代表路由通过禁用 JS 展开、键盘操作、翻面、筛选、前后翻页或学习进度检查。Arizona 访客 HTML 与 RSC 检查涵盖 143 张受保护学习卡和 16 张受保护传统闪卡。
- D 类 2 页旧快照为短规则或链接索引。CT 从一段费用说明扩展到法规、修订法案、州手册和申请指引。NC 从 3 条裸链接扩展到法规和行政规则的用途、2026 版手册和两处条文解读。两页通过 390px、1280px、无 JS、键盘导航检查。
- E 类 19 入口最终均为 noindex, follow，且都排除在 sitemap 外。保持两个 308 别名、六个访客 307 跳转和根 Daily Study 的流式登录跳转。5 个个人数据读取接口对访客返回 401。
- 已审核样题沿用原有审核日期和内容指纹。来源复核遇到部分政府站点的 403 或超时，有确定的官方替代来源时更新了展示链接。仍无法直接重开的个别引用保留原有审核依据。

## Arizona 基线警告

- az-206: status published but not active (dates)。该历史题供旧记录解读，2026-11-19 起暂停新抽题，由审核记录中的 az-208 替代。本次白名单和游客取题检查均排除旧题。
- No published questions specifically drill exam-day / open-book procedure (study chapter exam-day)。脚本对题干检查 exam day、open book 和 passing score。原始 0cf3db9 与本次版本均报告这两条警告，失败数为 0。本次现有十个 Arizona 专题的渲染和抽题验收不受影响。

## 路由和交互

- 747 条附件路径已用本地 HTTP 检查，无意外 404 或 5xx。三个独立构造的无效路径返回 404。本地 sitemap 637 项与正式 638 项的唯一差异为 /daily-study/。Next.js 构建清单包含 197 个页面条目。
- /question-updates/ 保留带参数的 307，浏览器打开工具弹窗的正常空状态。无效更新 ID 进入工具弹窗并显示暂不可用。有效州的无结果题库筛选仍返回 200，可切回全部题目。浏览器分别模拟首批和翻页接口返回 503，两个重试均恢复出题，公开样题始终可读。
- Edge 禁用 JavaScript 逐页打开新增的 31 页。14 组 1440px 或 390px 组合通过布局与纯白检查。CO、CA、NY、AZ 游客完成 Quick 10 并提交结果，Arizona 结果页进入错题本。免费和 Pro 本地测试账户均通过登录 next 回到 Copy Certification，分别获得 0 和 11 道交互题。
- 题库回归核对审核指纹、初始 HTML、RSC 与 306 个浏览器 JS 分块，未发现扫描范围内 5,548 道非样题的题干出现在客户端分块。新增 31 页逐页核验游客取题州别、专题及免费边界。
- 19 个通用州 passing-score 页面另列意图与重复审查。附件的 861 种查询参数未逐条请求。

## 逐页矩阵

以下为本地证据。所有行的本地 X-Robots-Tag 均为空。完整官方出处、标题、描述及附件正式快照见随交付的 JSON。C、D 为候选，不代表 GSC 已报告软 404。

| URL | 分类 | HTTP／落地页 | 初始 HTML 正文 | 官方出处 | Canonical 路径／robots | 本地功能检查 |
| --- | --- | --- | --- | --- | --- | --- |
| /missouri/questions/ | A · GSC 已报告 | 200 | 5 道题有答案及解释 | [1](https://revisor.mo.gov/main/OneSection.aspx?section=486.630) [2](https://revisor.mo.gov/main/OneSection.aspx?section=486.645) [3](https://s1.sos.mo.gov/business/notary/notary_faq) +1 | /missouri/questions/ · index, follow | 检查点 Quick 10 通过 |
| /new-mexico/questions/ | A · GSC 已报告 | 200 | 5 道题有答案及解释 | [1](https://www.sos.nm.gov/notary-and-apostille/notary-commissions/training-resources/) [2](https://www.sos.nm.gov/notary-and-apostille/notary-commissions/stamp-requirements/) [3](https://www.sos.nm.gov/notary-and-apostille/notary-commissions/journal-requirements/) +2 | /new-mexico/questions/ · index, follow | 检查点 Quick 10 通过 |
| /oregon/questions/ | A · GSC 已报告 | 200 | 5 道题有答案及解释 | [1](https://sos.oregon.gov/business/notary/pages/oregon-notary-online-system-faq.aspx) [2](https://sos.oregon.gov/business/notary/Pages/oregon-notary-public-faq.aspx) [3](https://sos.oregon.gov/business/notary/Pages/remote-online-notarization.aspx) | /oregon/questions/ · index, follow | 检查点 Quick 10 通过 |
| /rhode-island/questions/ | A · GSC 已报告 | 200 | 5 道题有答案及解释 | [1](https://www.sos.ri.gov/Divisions/NotaryPublic/ApplyForNewCommission) [2](https://docs.sos.ri.gov/documents/BusinessServices/notary-standards-of-conduct-for-notaries-amended.pdf#page=2) [3](https://docs.sos.ri.gov/documents/BusinessServices/notary-standards-of-conduct-for-notaries-amended.pdf#page=7) +2 | /rhode-island/questions/ · index, follow | 检查点 Quick 10 通过 |
| /wisconsin/questions/ | A · GSC 已报告 | 200 | 5 道题有答案及解释 | [1](https://dfi.wi.gov/Documents/ConsumerServices/NotaryPublic/NotaryHandbook.pdf#page=4) [2](https://dfi.wi.gov/Documents/ConsumerServices/NotaryPublic/NotaryHandbook.pdf#page=5) [3](https://dfi.wi.gov/Documents/ConsumerServices/NotaryPublic/NotaryHandbook.pdf#page=16) +2 | /wisconsin/questions/ · index, follow | 检查点 Quick 10 通过 |
| /arizona/questions/acknowledgments/ | B · 题库／专题候选 | 200 | 2 道样题、规则与核验日期 | [1](https://www.azleg.gov/ars/41/00251.htm) | /arizona/questions/acknowledgments/ · index, follow | 访客场次 8 题 · AZ |
| /arizona/questions/commission/ | B · 题库／专题候选 | 200 | 2 道样题、规则与核验日期 | [1](https://www.azleg.gov/ars/41/00269.htm) | /arizona/questions/commission/ · index, follow | 访客场次 12 题 · AZ |
| /arizona/questions/copy-certification/ | B · 题库／专题候选 | 200 | 0 道样题、规则与核验日期 | [1](https://www.azleg.gov/ars/41/00253.htm) [2](https://www.azleg.gov/ars/41/00319.htm) [3](https://www.azleg.gov/ars/41/00265.htm) | /arizona/questions/copy-certification/ · index, follow | 访客场次 0 题 · AZ |
| /arizona/questions/electronic-ron/ | B · 题库／专题候选 | 200 | 1 道样题、规则与核验日期 | [1](https://www.azleg.gov/ars/41/00263.htm) [2](https://www.azleg.gov/ars/41/00254.htm) | /arizona/questions/electronic-ron/ · index, follow | 访客场次 1 题 · AZ |
| /arizona/questions/identification/ | B · 题库／专题候选 | 200 | 2 道样题、规则与核验日期 | [1](https://www.azleg.gov/ars/41/00255.htm) [2](https://www.azleg.gov/ars/41/00253.htm) | /arizona/questions/identification/ · index, follow | 访客场次 11 题 · AZ |
| /arizona/questions/journals/ | B · 题库／专题候选 | 200 | 2 道样题、规则与核验日期 | [1](https://www.azleg.gov/ars/41/00319.htm) | /arizona/questions/journals/ · index, follow | 访客场次 6 题 · AZ |
| /arizona/questions/jurats/ | B · 题库／专题候选 | 200 | 2 道样题、规则与核验日期 | [1](https://www.azleg.gov/ars/41/00251.htm) [2](https://www.azleg.gov/ars/41/00265.htm) [3](https://www.azleg.gov/ars/41/00264.htm) | /arizona/questions/jurats/ · index, follow | 访客场次 6 题 · AZ |
| /arizona/questions/new-laws/ | B · 题库／专题候选 | 200 | 2 道样题、规则与核验日期 | [1](https://www.azleg.gov/legtext/57Leg/2R/laws/0031.pdf#page=5) [2](https://www.azleg.gov/general-effective-dates/) [3](https://www.azleg.gov/ars/1/00241.htm) +1 | /arizona/questions/new-laws/ · index, follow | 访客场次 3 题 · AZ |
| /arizona/questions/prohibited-acts/ | B · 题库／专题候选 | 200 | 2 道样题、规则与核验日期 | [1](https://www.azleg.gov/ars/41/00252.htm) [2](https://www.azleg.gov/ars/41/00273.htm) | /arizona/questions/prohibited-acts/ · index, follow | 访客场次 7 题 · AZ |
| /arizona/questions/seals-fees/ | B · 题库／专题候选 | 200 | 2 道样题、规则与核验日期 | [1](https://www.azleg.gov/ars/41/00264.htm) [2](https://apps.azsos.gov/public_services/Title_02/2-12.pdf) [3](https://www.azleg.gov/ars/41/00266.htm) | /arizona/questions/seals-fees/ · index, follow | 访客场次 6 题 · AZ |
| /arkansas/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://www.sos.arkansas.gov/uploads/bcs/NOTARYAPOSTILLECustomerManual_%28July_2026%29.pdf#page=13) [2](https://www.sos.arkansas.gov/frequently-asked-questions) [3](https://www.sos.arkansas.gov/uploads/bcs/NotaryHandbook2025.pdf#page=12) +1 | /arkansas/questions/ · index, follow | 访客场次 15 题 · AR |
| /california/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://www.sos.ca.gov/notary/qualifications) [2](https://notary.cdn.sos.ca.gov/forms/notary-handbook-current.pdf#page=13) [3](https://notary.cdn.sos.ca.gov/forms/notary-handbook-current.pdf#page=47) +2 | /california/questions/ · index, follow | 访客场次 15 题 · CA |
| /colorado/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://www.coloradosos.gov/pubs/rule_making/CurrentRules/8CCR1505-11Notary.pdf#page=3) [2](https://www.coloradosos.gov/pubs/notary/FAQ/duties.html) [3](https://www.coloradosos.gov/pubs/notary/FAQ/seals.html) | /colorado/questions/ · index, follow | 访客场次 15 题 · CO |
| /connecticut/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://portal.ct.gov/-/media/sots/business-services/notary/state_of_connecticut_notary_public_manual_rev2023.pdf#page=6) [2](https://portal.ct.gov/-/media/sots/business-services/notary/state_of_connecticut_notary_public_manual_rev2023.pdf#page=12) [3](https://portal.ct.gov/-/media/sots/business-services/notary/state_of_connecticut_notary_public_manual_rev2023.pdf#page=10) +2 | /connecticut/questions/ · index, follow | 访客场次 15 题 · CT |
| /hawaii/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://ag.hawaii.gov/notaries-public/) [2](https://data.capitol.hawaii.gov/hrscurrent/Vol10_Ch0436-0474/HRS0456/HRS_0456-0001_0006.htm) [3](https://ag.hawaii.gov/wp-content/uploads/2022/03/HAR-Ch-5-11.pdf) | /hawaii/questions/ · index, follow | 访客场次 15 题 · HI |
| /illinois/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://www.ilsos.gov/content/dam/departments/index/register/volume49/register_volume49_2.pdf) [2](https://www.ilga.gov/documents/legislation/ilcs/documents/000503120K6-102.htm) [3](https://www.ilga.gov/Documents/legislation/ilcs/documents/000503120K6-101.htm) +1 | /illinois/questions/ · index, follow | 访客场次 15 题 · IL |
| /indiana/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://www.in.gov/sos/business/files/New-Notary-System-FAQs-5-4-26.pdf#page=5) [2](https://www.in.gov/dA/93ab6b5f72/New-Notary-System-FAQs-5-4-26.pdf?language_id=1#page=5) [3](https://www.in.gov/sboa/files/Grosser_SOS-Business-Services-Division_Notary.pdf#page=2) +2 | /indiana/questions/ · index, follow | 访客场次 15 题 · IN |
| /louisiana/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://www.legis.la.gov/Legis/Law.aspx?d=92603) [2](https://www.legis.la.gov/legis/ViewDocument.aspx?d=1425568) [3](https://www.sos.la.gov/notary/frequently-asked-questions) +2 | /louisiana/questions/ · index, follow | 访客场次 15 题 · LA |
| /maine/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://legislature.maine.gov/statutes/4/title4sec1923.html) [2](https://legislature.maine.gov/statutes/4/title4sec1904.html) [3](https://legislature.maine.gov/statutes/4/title4sec1920.html) +2 | /maine/questions/ · index, follow | 访客场次 15 题 · ME |
| /maryland/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://sos.maryland.gov/Notary/Pages/NewApplicant.aspx) [2](https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=gsg&section=18-203&enactments=false) [3](https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=gsg&section=18-206&enactments=false) +2 | /maryland/questions/ · index, follow | 访客场次 15 题 · MD |
| /montana/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://sosmt.gov/notary/applying-for-a-commission-new-and-renewal/) [2](https://sosmt.gov/notary/montana-notary-statutes-and-administrative-rules/) | /montana/questions/ · index, follow | 访客场次 15 题 · MT |
| /nebraska/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://nebraskalegislature.gov/laws/statutes.php?statute=64-101) [2](https://nebraskalegislature.gov/laws/statutes.php?statute=64-105.01) [3](https://sos.nebraska.gov/notary-frequently-asked-questions) | /nebraska/questions/ · index, follow | 访客场次 15 题 · NE |
| /nevada/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://www.leg.state.nv.us/NRS/NRS-240.html) | /nevada/questions/ · index, follow | 访客场次 15 题 · NV |
| /new-jersey/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://www.njportal.com/DOR/NotaryExam/) [2](https://www.nj.gov/treasury/revenue/pdf/notarypublicmanual.pdf#page=8) [3](https://www.nj.gov/treasury/revenue/pdf/notarypublicmanual.pdf#page=7) +1 | /new-jersey/questions/ · index, follow | 访客场次 15 题 · NJ |
| /new-york/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://dos.ny.gov/notary-public-license-law-0) [2](https://dos.ny.gov/notary-public-frequently-asked-questions) | /new-york/questions/ · index, follow | 访客场次 15 题 · NY |
| /north-carolina/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/ByChapter/Chapter_10B.html) [2](https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_10B/GS_10B-20.html) [3](https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_10B/GS_10B-31.html) | /north-carolina/questions/ · index, follow | 访客场次 15 题 · NC |
| /pennsylvania/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://www.pa.gov/content/dam/copapwp-pagov/en/dos/programs/notary/electronic-notarization/RULONA-Act-73-of-2013-as-amended-11-2022.pdf) [2](https://www.pa.gov/agencies/dos/programs/notaries/examination-requirement) | /pennsylvania/questions/ · index, follow | 访客场次 15 题 · PA |
| /texas/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://www.sos.texas.gov/texreg/archive/December262025/Adopted%20Rules/1.ADMINISTRATION.html) [2](https://tcss.legis.texas.gov/resources/GV/htm/GV.406.htm) | /texas/questions/ · index, follow | 访客场次 15 题 · TX |
| /utah/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://notary.utah.gov/qualifications-and-process/) [2](https://notary.utah.gov/faqs/) [3](https://le.utah.gov/xcode/Title46/Chapter1/C46-1-S2_2026050620260506.pdf) +2 | /utah/questions/ · index, follow | 访客场次 15 题 · UT |
| /vermont/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://outside.vermont.gov/dept/sos/office_professional_regulation/exams/notary_public_state_jurisprudence_exam.pdf) [2](https://outside.vermont.gov/dept/sos/office_professional_regulation/professions/notary_public/notary_public_administrative_rules.pdf) [3](https://legislature.vermont.gov/statutes/section/26/103/05365) +2 | /vermont/questions/ · index, follow | 访客场次 15 题 · VT |
| /wyoming/questions/ | B · 题库／专题候选 | 200 | 5 道题有答案及解释 | [1](https://sos.wyo.gov/Forms/NotariesPublic/WYNotaryApp.pdf) [2](https://sos.wyo.gov/Services/Docs/Stamp-Requirements-and-Sample.pdf) [3](https://sos.wyo.gov/Services/Docs/Notary-Education-Presentation_effective-07.01.2021.pdf) +2 | /wyoming/questions/ · index, follow | 访客场次 15 题 · WY |
| /arizona-notary-study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://www.azleg.gov/ars/41/00273.htm) [2](https://www.azleg.gov/ars/41/00316.htm) | /arizona-notary-study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /arizona/flashcards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://www.azleg.gov/ars/41/00255.htm) [2](https://www.azleg.gov/ars/41/00254.htm) | /arizona/flashcards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /arkansas/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://www.sos.arkansas.gov/uploads/bcs/NotaryHandbook2025.pdf) | /arkansas/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /california/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://notary.cdn.sos.ca.gov/forms/notary-handbook-current.pdf) | /california/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /colorado/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://www.coloradosos.gov/pubs/notary/FAQ/duties.html) | /colorado/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /connecticut/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://portal.ct.gov/-/media/sots/business-services/notary/state_of_connecticut_notary_public_manual_rev2023.pdf?hash=16EF7EBB701DFF05F62495C282351BFF&rev=a50b095808bf4eb2a715e864480fe05a) | /connecticut/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /hawaii/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://data.capitol.hawaii.gov/hrscurrent/Vol10_Ch0436-0474/HRS0456/HRS_0456-0001.htm) [2](https://data.capitol.hawaii.gov/hrscurrent/Vol10_Ch0436-0474/HRS0456/HRS_0456-0001_0006.htm) | /hawaii/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /illinois/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://www.ilsos.gov/publications/pdf_publications/ipub16.pdf) [2](https://www.ilsos.gov/content/dam/departments/index/register/volume47/register_volume47_24.pdf) | /illinois/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /indiana/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://www.in.gov/sos/business/files/New-Notary-System-FAQs-5-4-26.pdf) [2](https://inbiz.in.gov/Assets/NotaryGuide.pdf) | /indiana/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /louisiana/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://www.sos.la.gov/notary/application-process) [2](https://www.legis.la.gov/legis/Law.aspx?d=109072) | /louisiana/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /maine/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://www.maine.gov/sos/cec/notary/faqnp.pdf) [2](https://legislature.maine.gov/statutes/4/title4sec1916.html) | /maine/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /maryland/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=gsg&section=18-204&enactments=false) [2](https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=gsg&section=18-215&enactments=false) | /maryland/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /missouri/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://revisor.mo.gov/main/OneSection.aspx?section=486.800) [2](https://revisor.mo.gov/main/OneSection.aspx?section=486.745) | /missouri/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /montana/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://mca.legmt.gov/bills/mca/title_0010/chapter_0050/part_0060/section_0030/0010-0050-0060-0030.html) [2](https://mca.legmt.gov/bills/mca/title_0010/chapter_0050/part_0060/section_0180/0010-0050-0060-0180.html) | /montana/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /nebraska/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://nebraskalegislature.gov/laws/statutes.php?statute=64-101) [2](https://nebraskalegislature.gov/laws/statutes.php?statute=64-105.03) | /nebraska/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /nevada/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://www.leg.state.nv.us/NRS/NRS-240.html) | /nevada/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /new-jersey/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://pub.njleg.gov/bills/2020/PL21/179_.PDF) [2](https://www.nj.gov/treasury/revenue/pdf/notarypublicmanual.pdf) | /new-jersey/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /new-mexico/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://www.srca.nm.gov/parts/title12/12.009.0004.html) [2](https://www.srca.nm.gov/parts/title12/12.009.0003.html) | /new-mexico/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /new-york/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://dos.ny.gov/notary-public-frequently-asked-questions) [2](https://dos.ny.gov/notary-public-license-law-0) | /new-york/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /north-carolina/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_10B/GS_10B-3.html) | /north-carolina/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /ohio/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://codes.ohio.gov/ohio-revised-code/section-147.65) [2](https://codes.ohio.gov/ohio-revised-code/section-147.542) | /ohio/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /oregon/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://sos.oregon.gov/business/notary/Documents/notary-guide.pdf) | /oregon/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /pennsylvania/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://www.pa.gov/content/dam/copapwp-pagov/en/dos/programs/notary/electronic-notarization/RULONA-Act-73-of-2013-as-amended-11-2022.pdf) | /pennsylvania/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /rhode-island/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://webserver.rilegislature.gov/Statutes/TITLE42/42-30.1/42-30.1-6.htm) [2](https://docs.sos.ri.gov/documents/BusinessServices/notary-standards-of-conduct-for-notaries-amended.pdf) | /rhode-island/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /texas/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://tcss.legis.texas.gov/resources/GV/htm/GV.406.htm) [2](https://tcss.legis.texas.gov/resources/CP/htm/CP.121.htm) | /texas/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /utah/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://le.utah.gov/xcode/Title46/Chapter1/C46-1_1800010118000101.pdf) | /utah/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /vermont/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://legislature.vermont.gov/statutes/fullchapter/26/103) | /vermont/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /wisconsin/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://dfi.wi.gov/Pages/ConsumerServices/NotaryPublic/NotaryFileOnline.aspx) [2](https://dfi.wi.gov/Documents/ConsumerServices/NotaryPublic/NotaryHandbook.pdf) | /wisconsin/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /wyoming/study-cards/ | C · 学习卡候选 | 200 | 2 张完整示例卡 | [1](https://wyoleg.gov/statutes/compress/title32.pdf) | /wyoming/study-cards/ · index, follow | 初始 HTML 通过，代表性浏览器交互通过 |
| /connecticut/laws/ | D · 法规索引候选 | 200 | 193 正文词 · 4 外链 | [1](https://www.cga.ct.gov/current/pub/chap_033.htm) [2](https://www.cga.ct.gov/2026/ACT/PA/PDF/2026PA-00081-R00SB-00294-PA.PDF) [3](https://portal.ct.gov/-/media/sots/business-services/notary/state_of_connecticut_notary_public_manual_rev2023.pdf?hash=16EF7EBB701DFF05F62495C282351BFF&rev=a50b095808bf4eb2a715e864480fe05a) +1 | /connecticut/laws/ · index, follow | 来源、学习入口、键盘与无 JS 通过 |
| /north-carolina/laws/ | D · 法规索引候选 | 200 | 269 正文词 · 9 外链 | [1](https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/ByArticle/Chapter_10B/Article_1.html) [2](https://www3.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_10B/GS_10B-8.html) [3](https://www.sosnc.gov/webfiles/documents/adminrules/18_sos/18_NCAC_07_rules_july_2025.pdf) +6 | /north-carolina/laws/ · index, follow | 来源、学习入口、键盘与无 JS 通过 |
| /account/ | E · 私人入口 | 200 · /account/ | Account Settings | — | /account/ · noindex, follow | 访客落地、sitemap 排除 |
| /account/billing/ | E · 私人入口 | 200 · /account/billing/ | Billing & Access | — | /account/billing/ · noindex, follow | 访客落地、sitemap 排除 |
| /account/delete/ | E · 私人入口 | 307 → 200 · /login/ | Sign in | — | /login/ · noindex, follow | 访客落地、sitemap 排除 |
| /account/referrals/ | E · 私人入口 | 200 · /account/referrals/ | Invite & Credits | — | /account/referrals/ · noindex, follow | 访客落地、sitemap 排除 |
| /arizona/account/ | E · 私人入口 | 308 → 200 · /account/ | Account Settings | — | /account/ · noindex, follow | 访客落地、sitemap 排除 |
| /arizona/wrong-answers/ | E · 私人入口 | 308 → 200 · /wrong-answers/ | Wrong-answer notebook | — | /wrong-answers/ · noindex, follow | 访客落地、sitemap 排除 |
| /connecticut/daily-study/ | E · 私人入口 | 307 → 200 · /login/?next=%2Fconnecticut%2Fdaily-study%2F | Sign in | — | /login/ · noindex, follow | 访客落地、sitemap 排除 |
| /daily-study/ | E · 私人入口 | 200（HTML refresh）→ 200 · /login/?next=%2Fdaily-study%2F | Sign in | — | /login/ · noindex, follow | 访客落地、sitemap 排除 |
| /dashboard/ | E · 私人入口 | 200 · /dashboard/ | Dashboard | — | /dashboard/ · noindex, follow | 访客落地、sitemap 排除 |
| /forgot-password/ | E · 私人入口 | 200 · /forgot-password/ | Forgot password | — | /forgot-password/ · noindex, follow | 访客落地、sitemap 排除 |
| /login/ | E · 私人入口 | 200 · /login/ | Sign in | — | /login/ · noindex, follow | 访客落地、sitemap 排除 |
| /louisiana/daily-study/ | E · 私人入口 | 307 → 200 · /login/?next=%2Flouisiana%2Fdaily-study%2F | Sign in | — | /login/ · noindex, follow | 访客落地、sitemap 排除 |
| /new-york/daily-study/ | E · 私人入口 | 307 → 200 · /login/?next=%2Fnew-york%2Fdaily-study%2F | Sign in | — | /login/ · noindex, follow | 访客落地、sitemap 排除 |
| /north-carolina/daily-study/ | E · 私人入口 | 307 → 200 · /login/?next=%2Fnorth-carolina%2Fdaily-study%2F | Sign in | — | /login/ · noindex, follow | 访客落地、sitemap 排除 |
| /pennsylvania/daily-study/ | E · 私人入口 | 307 → 200 · /login/?next=%2Fpennsylvania%2Fdaily-study%2F | Sign in | — | /login/ · noindex, follow | 访客落地、sitemap 排除 |
| /register/ | E · 私人入口 | 200 · /register/ | Create a free account | — | /register/ · noindex, follow | 访客落地、sitemap 排除 |
| /reset-password/ | E · 私人入口 | 200 · /reset-password/ | Reset password | — | /reset-password/ · noindex, follow | 访客落地、sitemap 排除 |
| /verify-email/ | E · 私人入口 | 200 · /verify-email/ | Email verification | — | 无 · noindex, follow | 访客落地、sitemap 排除 |
| /wrong-answers/ | E · 私人入口 | 200 · /wrong-answers/ | Wrong-answer notebook | — | /wrong-answers/ · noindex, follow | 访客落地、sitemap 排除 |
