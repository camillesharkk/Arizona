# 网站评价迁移手册

## 发布顺序

1. 核对正式部署使用的 Neon 项目、分支、实际连接来源、已应用迁移和本次提交。按现有流程创建恢复点，记录部署 SHA、迁移账本和恢复点编号。
2. 确认 024 和同时发布的头像存储迁移为审核过的待执行项。使用项目的 `npm run db:migrate`。迁移工具按文件名执行账本尚未登记的全部 SQL。
3. `024_website_reviews` 新建 `website_reviews` 和只追加的 `website_review_audit`，建立公开查询与每账号一条有效评价的索引，并导入八条已有精选评价。迁移通过唯一 `import_key` 重放时保留既有导入值和管理状态。生产发布回读评价数、独立统计、首页和 `/reviews/`。
4. 正式回读时，新环境的站内评价可为空，八条精选原始样本应有 34 星，独立样本平均 4.25。若已有隐藏、删除或撤销同意的评价，实际公开样本统计按当前状态变动。

## 来源与统计

- 首页展示授权精选评价及原有单条评分。站长提供的整体分数缺少全量样本、范围和统计日期，已从页面移除。Seattle 导入记录待核对原产品和版本，暂停在首页、评价列表和公开汇总展示。
- 八条精选属于授权导入，记录站长确认授权和导入时确认的同意时间。未提供原始评价日期，因此公开页省略评价日期，按日期区间筛选时不纳入这八条。
- 站内提交按原始 1–5 整数星计算。列表和后台沿用同一个查询，按来源统计数量、星数和平均分。隐藏、删除、无公开同意或作者账号已删除的记录不参与公开汇总。
- 站内平均值保留两位小数，无站内评价时显示空状态。后台可复核两个来源的各自统计。

## 精选照片与顺序

文件位于 `public/images/learner-reviews/`。每项的导入键由 `home-learner-v1:` 和对应文件名去除扩展名后组成。SQL 为每条记录固定指定一个文件路径。

1. Lila Rose — `lila-rose.webp`
2. Karim El Said — `karim-el-said.webp`
3. Hannah Bennett — `hannah-bennett.webp`
4. Megan Cole — `megan-cole.webp`
5. Sofia Mendez — `sofia-mendez.webp`
6. Travis Hale — `travis-hale.webp`
7. Clara Voss — `clara-voss.webp`
8. Ethan Ward — `ethan-ward.webp`

站内评价可选择引用当前已处理的公开头像路径。没有图片、请求失败或未勾选头像时使用公开昵称的首字母。账号头像的部署条件见 [头像存储手册](profile-avatar-storage.md)。

## 权限与登录草稿

游客可阅读、筛选、分页和填写表单。公开 API 输出展示所需字段和站内来源的汇总。关注单条评价时可通过现有联系表报告该评价。

写入沿用同源保护、现有登录、服务器账号归属和限流。账号能修改或删除自己发表的有效评价。删除保留内部审计。后台沿用 `OPERATIONS_ADMIN_EMAILS` 检查。管理员仅能隐藏和恢复，必须填写内部原因，审计记录操作者、时间与原因。保留有效批评及所有合法评级。

草稿通过当前标签页的 `sessionStorage` 最长保存 24 小时。匿名表单明确发起登录时，短期随机回执把草稿和当前登录返回位置关联。登录成功后，将草稿转入当前账号的浏览器作用域并清除游客副本，恢复后仍需手动确认并发布。URL 仅保存筛选与回执，不放入正文、邮箱或地区。回执在恢复前经匹配后从显示地址移除，采集的页面路径也移除该回执。公开同意和照片选择需重新确认。发布成功或放弃草稿时清除对应草稿。

## 验证命令

- `node scripts/website-reviews-verify.mjs` 检查验证规则、导入清单和草稿作用域。
- `node scripts/website-review-routes-verify.mjs` 检查写请求与管理员权限约束。
- `node scripts/website-review-pg-verify.mjs` 使用 `WEBSITE_REVIEWS_TEST_DATABASE_URL` 指向本机隔离的 Postgres 兼容实例。测试会建立和删除随机命名的临时 schema，并检查迁移重放、真实 SQL 写入、汇总、归属、管理和审计。
