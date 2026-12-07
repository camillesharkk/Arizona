import postgres from "postgres";
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "crypto";
import type { AccountDeletionTombstone, EmailType, EntitlementRow, EntitlementStatus, ExamRow, GuestExamRow, QuestionStat, Store, TokenRow, UserRow } from "./types";

let client: ReturnType<typeof postgres> | null = null;
const learningSql = new AsyncLocalStorage<{ sql: ReturnType<typeof postgres>; userId: string }>();

function db() {
  const transaction = learningSql.getStore();
  if (transaction) return transaction.sql;
  if (!client) {
    client = postgres(process.env.DATABASE_URL as string, {
      max: 1,
      ssl: process.env.DATABASE_URL?.includes("localhost") ? false : "require",
    });
  }
  return client;
}

export function getPgSql() {
  return db();
}

export async function ensurePgSchema() {
  await assertSchema();
}

export async function withPaddlePaymentTransaction<T>(transactionId: string, userId: string, action: () => Promise<T>) {
  await assertSchema();
  return db().begin(async (transaction) => {
    await transaction`select pg_advisory_xact_lock(881122, hashtext(${transactionId}))`;
    const [order] = userId ? [] : await transaction`
      select user_id from commerce_orders where provider = 'paddle' and provider_order_id = ${transactionId}
    `;
    const accountId = userId || (order ? String(order.user_id) : "");
    if (accountId) await transaction`select id from users where id = ${accountId} for update`;
    return learningSql.run({ sql: transaction as unknown as ReturnType<typeof postgres>, userId: accountId }, action);
  }) as Promise<T>;
}

let schemaCheck: Promise<void> | null = null;
let revisionColumnsReady = false;
let dailyStudyChoiceReady = false;

function assertSchema() {
  schemaCheck ??= checkSchema().catch(error => {
    schemaCheck = null;
    throw error;
  });
  return schemaCheck;
}

async function checkSchema() {
  const sql = db();
  try {
    const rows = await sql`select id from schema_migrations where id in ('001_init', '002_email_reminders', '003_entitlements', '004_commerce', '005_credits_devices', '006_referral_reversals', '007_account_lifecycle')`;
    if (rows.length < 7) throw new Error("missing");
  } catch {
    throw new Error("Postgres schema is missing. Set DATABASE_URL and run: npm run db:migrate");
  }
  revisionColumnsReady = await hasRevisionColumns();
  dailyStudyChoiceReady = await hasDailyStudyChoice();
}

async function hasDailyStudyChoice() {
  const columns = await db()`select column_name from information_schema.columns
    where table_schema = current_schema() and table_name = 'question_stats' and column_name = 'daily_study_only'`;
  return columns.length === 1;
}

async function hasRevisionColumns() {
  const columns = await db()`select column_name from information_schema.columns
    where table_schema = current_schema() and table_name = 'question_stats'
    and column_name in ('question_version', 'revision_history')`;
  return columns.length === 2;
}

async function requireRevisionStorage(questionId: string) {
  if (revisionColumnsReady || !questionId.startsWith("ny-")) return;
  // An operator may apply 016 while this application instance is still warm.
  revisionColumnsReady = await hasRevisionColumns();
  if (!revisionColumnsReady) {
    throw new Error("New York progress requires migration 016 before saving. No answer was saved.");
  }
}

function iso(v: unknown) {
  if (v == null) return null;
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

function dayStr(v: unknown) {
  if (v == null) return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).slice(0, 10);
}

function mapUser(r: Record<string, unknown>): UserRow {
  return {
    id: String(r.id),
    email: String(r.email),
    passwordHash: String(r.password_hash),
    name: r.name ? String(r.name) : null,
    emailVerified: Boolean(r.email_verified),
    emailVerifiedAt: iso(r.email_verified_at),
    deletedAt: iso(r.deleted_at),
    plan: r.plan === "pro" ? "pro" : "free",
    planStatus: String(r.plan_status),
    planExpiresAt: iso(r.plan_expires_at),
    billingCustomerId: r.billing_customer_id ? String(r.billing_customer_id) : null,
    billingSubscriptionId: r.billing_subscription_id ? String(r.billing_subscription_id) : null,
    emailDaily: Boolean(r.email_daily),
    emailWeekly: Boolean(r.email_weekly),
    emailExam: Boolean(r.email_exam),
    createdAt: iso(r.created_at) as string,
    lastLoginAt: iso(r.last_login_at),
    lastStudyAt: iso(r.last_study_at),
    streakDays: Number(r.streak_days || 0),
    lastStudyDate: dayStr(r.last_study_date),
    bestScore: r.best_score == null ? null : Number(r.best_score),
    examDate: dayStr(r.exam_date),
  };
}

function mapStat(r: Record<string, unknown>): QuestionStat {
  return {
    userId: String(r.user_id),
    questionId: String(r.question_id),
    questionVersion: Number(r.question_version || 1),
    revisionHistory: (r.revision_history || []) as QuestionStat["revisionHistory"],
    topic: String(r.topic),
    bank: String(r.bank),
    chapter: String(r.chapter),
    firstCorrect: r.first_correct == null ? null : Boolean(r.first_correct),
    lastCorrect: r.last_correct == null ? null : Boolean(r.last_correct),
    wrongCount: Number(r.wrong_count),
    rightCount: Number(r.right_count),
    reviewCount: Number(r.review_count || 0),
    consecutiveCorrect: Number(r.consecutive_correct || 0),
    reviewStage: Number(r.review_stage || 0),
    lastWrongAt: r.last_wrong_at ? iso(r.last_wrong_at) : null,
    lastReviewedAt: r.last_reviewed_at ? iso(r.last_reviewed_at) : null,
    nextReviewAt: r.next_review_at ? iso(r.next_review_at) : null,
    reviewPlan: r.review_plan ? String(r.review_plan) : null,
    state: r.state ? String(r.state) : "AZ",
    lastSelected: r.last_selected ? String(r.last_selected) : null,
    lastCorrectOption: r.last_correct_option ? String(r.last_correct_option) : null,
    firstAt: iso(r.first_at),
    lastAt: iso(r.last_at),
    mastered: Boolean(r.mastered),
    favorited: Boolean(r.favorited),
    savedForReview: Boolean(r.saved_for_review),
    dailyStudyOnly: Boolean(r.daily_study_only),
  };
}

function mapGuestExam(row: Record<string, unknown>): GuestExamRow {
  const document = (value: unknown) => typeof value === "string" ? JSON.parse(value) : value;
  return { owner: String(row.owner), state: String(row.state), examId: String(row.exam_id),
    sitting: document(row.sitting), result: row.result == null ? null : document(row.result) };
}

export const pgStore: Store = {
  async getGuestExam(owner, state) {
    await assertSchema();
    const rows = await db()`select * from guest_exams where owner = ${owner} and state = ${state} limit 1`;
    return rows[0] ? mapGuestExam(rows[0] as Record<string, unknown>) : null;
  },
  async reserveGuestExam(row) {
    await assertSchema();
    const sitting = JSON.stringify(row.sitting);
    const rows = await db()`insert into guest_exams (owner, state, exam_id, sitting)
      values (${row.owner}, ${row.state}, ${row.examId}, ${sitting})
      on conflict (owner, state) do nothing returning *`;
    if (rows[0]) return mapGuestExam(rows[0] as Record<string, unknown>);
    const existing = await this.getGuestExam(row.owner, row.state);
    if (!existing) throw new Error("invalid_exam");
    return existing;
  },
  async finishGuestExam(owner, state, examId, result) {
    await assertSchema();
    const encoded = JSON.stringify(result);
    const rows = await db()`update guest_exams set result = ${encoded}
      where owner = ${owner} and state = ${state} and exam_id = ${examId} and result is null returning *`;
    if (rows[0]) return { row: mapGuestExam(rows[0] as Record<string, unknown>), duplicate: false };
    const row = await this.getGuestExam(owner, state);
    if (!row || row.examId !== examId || !row.result) throw new Error("invalid_exam");
    return { row, duplicate: true };
  },
  async accountTransaction<T>(userId: string, action: (store: Store) => Promise<T>): Promise<T> {
    const current = learningSql.getStore();
    if (current) {
      if (current.userId !== userId) throw new Error("Cross-account store transaction");
      return action(pgStore);
    }
    await assertSchema();
    return db().begin(async transaction => {
      await transaction`select id from users where id = ${userId} for update`;
      return learningSql.run({ sql: transaction as unknown as ReturnType<typeof postgres>, userId }, () => action(pgStore));
    }) as Promise<T>;
  },
  async learningTransaction<T>(userId: string, action: (store: Store) => Promise<T>): Promise<T> {
    if (!learningSql.getStore()) {
      await assertSchema();
      await requireRevisionStorage("ny-learning");
    }
    return pgStore.accountTransaction(userId, action);
  },
  async getUserByEmail(email) {
    await assertSchema();
    const rows = await db()`select * from users where email = ${email} and deleted_at is null limit 1`;
    return rows[0] ? mapUser(rows[0] as Record<string, unknown>) : null;
  },
  async getUserById(id) {
    await assertSchema();
    const rows = await db()`select * from users where id = ${id} limit 1`;
    return rows[0] ? mapUser(rows[0] as Record<string, unknown>) : null;
  },
  async createUser(data) {
    await assertSchema();
    const id = randomUUID();
    const createdAt = new Date().toISOString();
    await db()`insert into users (id, email, password_hash, name, created_at)
      values (${id}, ${data.email}, ${data.passwordHash}, ${data.name}, ${createdAt})`;
    return (await this.getUserById(id))!;
  },
  async updateUser(id, patch) {
    const cur = await this.getUserById(id);
    if (!cur) throw new Error("not_found");
    const next = { ...cur, ...patch, id };
    await db()`update users set
      email = ${next.email},
      password_hash = ${next.passwordHash},
      name = ${next.name},
      email_verified = ${next.emailVerified},
      email_verified_at = ${next.emailVerifiedAt},
      deleted_at = ${next.deletedAt},
      plan = ${next.plan},
      plan_status = ${next.planStatus},
      plan_expires_at = ${next.planExpiresAt},
      billing_customer_id = ${next.billingCustomerId},
      billing_subscription_id = ${next.billingSubscriptionId},
      email_daily = ${next.emailDaily},
      email_weekly = ${next.emailWeekly},
      email_exam = ${next.emailExam},
      last_login_at = ${next.lastLoginAt},
      last_study_at = ${next.lastStudyAt},
      streak_days = ${next.streakDays},
      last_study_date = ${next.lastStudyDate},
      best_score = ${next.bestScore},
      exam_date = ${next.examDate},
      updated_at = ${new Date().toISOString()}
      where id = ${id}`;
    return next;
  },
  async updatePlanCache(userId, plan) {
    await assertSchema();
    await db()`update users set plan = ${plan.plan}, plan_status = ${plan.planStatus},
      plan_expires_at = ${plan.planExpiresAt}, updated_at = now()
      where id = ${userId} and deleted_at is null`;
  },
  async putToken(row) {
    await assertSchema();
    await db()`delete from tokens where user_id = ${row.userId} and type = ${row.type}`;
    await db()`insert into tokens (token, type, user_id, expires_at, sent_to_email)
      values (${row.token}, ${row.type}, ${row.userId}, ${row.expiresAt}, ${row.sentToEmail ?? null})`;
  },
  async takeToken(token, type) {
    await assertSchema();
    const rows = await db()`select * from tokens where token = ${token} and type = ${type} limit 1`;
    if (!rows[0]) return null;
    await db()`delete from tokens where token = ${token}`;
    const r = rows[0] as Record<string, unknown>;
    if (new Date(String(iso(r.expires_at))) < new Date()) return null;
    return {
      token,
      type,
      userId: String(r.user_id),
      expiresAt: iso(r.expires_at) as string,
      sentToEmail: r.sent_to_email ? String(r.sent_to_email) : null,
    };
  },
  async upsertStat(stat) {
    await this.upsertStats!([stat]);
    return stat;
  },
  async upsertStats(stats) {
    if (!stats.length) return;
    await assertSchema();
    for (const stat of stats) await requireRevisionStorage(stat.questionId);
    if (!dailyStudyChoiceReady && stats.some(stat => stat.dailyStudyOnly)) {
      dailyStudyChoiceReady = await hasDailyStudyChoice();
      if (!dailyStudyChoiceReady) throw new Error("Daily Study save choices require migration 020.");
    }
    // Bind serialized JSON as text so postgres.js does not JSON-encode the string again.
    const rows = JSON.stringify(stats.map(stat => ({
      user_id: stat.userId, question_id: stat.questionId, topic: stat.topic,
      bank: stat.bank, chapter: stat.chapter, state: stat.state,
      first_correct: stat.firstCorrect, last_correct: stat.lastCorrect,
      wrong_count: stat.wrongCount, right_count: stat.rightCount,
      review_count: stat.reviewCount, consecutive_correct: stat.consecutiveCorrect,
      review_stage: stat.reviewStage, last_wrong_at: stat.lastWrongAt,
      last_reviewed_at: stat.lastReviewedAt, next_review_at: stat.nextReviewAt,
      review_plan: stat.reviewPlan || "v2", last_selected: stat.lastSelected,
      last_correct_option: stat.lastCorrectOption, first_at: stat.firstAt,
      last_at: stat.lastAt, mastered: stat.mastered, favorited: stat.favorited,
      saved_for_review: Boolean(stat.savedForReview), question_version: stat.questionVersion ?? 1,
      daily_study_only: Boolean(stat.savedForReview && stat.dailyStudyOnly),
      revision_history: stat.revisionHistory ?? [],
    })));
    const sql = db();
    await sql`insert into question_stats (
      user_id, question_id, topic, bank, chapter, state, first_correct, last_correct, wrong_count, right_count,
      review_count, consecutive_correct, review_stage, last_wrong_at, last_reviewed_at, next_review_at, review_plan,
      last_selected, last_correct_option, first_at, last_at, mastered, favorited, saved_for_review${revisionColumnsReady ? sql`, question_version, revision_history` : sql``}${dailyStudyChoiceReady ? sql`, daily_study_only` : sql``}
    ) select
      user_id, question_id, topic, bank, chapter, state, first_correct, last_correct, wrong_count, right_count,
      review_count, consecutive_correct, review_stage, last_wrong_at, last_reviewed_at, next_review_at, review_plan,
      last_selected, last_correct_option, first_at, last_at, mastered, favorited, saved_for_review${revisionColumnsReady ? sql`, question_version, revision_history` : sql``}${dailyStudyChoiceReady ? sql`, daily_study_only` : sql``}
      from jsonb_populate_recordset(null::question_stats, ${rows}::text::jsonb)
      on conflict (user_id, question_id) do update set
      ${revisionColumnsReady ? sql`question_version = excluded.question_version, revision_history = excluded.revision_history,` : sql``}
      first_correct = excluded.first_correct,
      first_at = excluded.first_at,
      last_correct = excluded.last_correct,
      wrong_count = excluded.wrong_count,
      right_count = excluded.right_count,
      review_count = excluded.review_count,
      consecutive_correct = excluded.consecutive_correct,
      review_stage = excluded.review_stage,
      last_wrong_at = excluded.last_wrong_at,
      last_reviewed_at = excluded.last_reviewed_at,
      next_review_at = excluded.next_review_at,
      review_plan = excluded.review_plan,
      state = excluded.state,
      last_selected = excluded.last_selected,
      last_correct_option = excluded.last_correct_option,
      last_at = excluded.last_at,
      mastered = excluded.mastered,
      favorited = excluded.favorited,
      saved_for_review = excluded.saved_for_review,
      ${dailyStudyChoiceReady ? sql`daily_study_only = excluded.daily_study_only,` : sql``}
      updated_at = now()
      where question_stats.user_id = excluded.user_id`;
  },
  async updateReviewStat(userId, questionId, patch) {
    await assertSchema();
    // Update only review flags, preserving answer history and avoiding a full-row upsert.
    const values: Record<string, boolean | number | string | null> = {};
    if (patch.mastered !== undefined) values.mastered = patch.mastered;
    if (patch.favorited !== undefined) values.favorited = patch.favorited;
    if (patch.wrongCount !== undefined) values.wrong_count = patch.wrongCount;
    if (patch.savedForReview !== undefined) values.saved_for_review = patch.savedForReview;
    if (patch.nextReviewAt !== undefined) values.next_review_at = patch.nextReviewAt;
    if (!Object.keys(values).length) return this.getStat(userId, questionId);
    const sql = db();
    const rows = await sql`update question_stats set ${sql(values)}, updated_at = now()
      where user_id = ${userId} and question_id = ${questionId} returning *`;
    return rows[0] ? mapStat(rows[0] as Record<string, unknown>) : null;
  },
  async claimAttempt(userId, attemptId, questionId) {
    await assertSchema();
    await requireRevisionStorage(questionId);
    const rows = await db()`insert into answer_attempts (user_id, attempt_id, question_id)
      values (${userId}, ${attemptId}, ${questionId})
      on conflict (user_id, attempt_id) do nothing
      returning attempt_id`;
    return rows.length > 0;
  },
  async claimAttempts(userId, attempts) {
    if (!attempts.length) return [];
    await assertSchema();
    for (const attempt of attempts) await requireRevisionStorage(attempt.questionId);
    const data = JSON.stringify(attempts.map(attempt => ({ attempt_id: attempt.attemptId, question_id: attempt.questionId })));
    const rows = await db()`insert into answer_attempts (user_id, attempt_id, question_id)
      select ${userId}, attempt_id, question_id
      from jsonb_to_recordset(${data}::text::jsonb) as attempts(attempt_id text, question_id text)
      on conflict (user_id, attempt_id) do nothing returning attempt_id`;
    return rows.map(row => String(row.attempt_id));
  },
  async getStat(userId, questionId) {
    await assertSchema();
    const rows = await db()`select * from question_stats where user_id = ${userId} and question_id = ${questionId} limit 1`;
    return rows[0] ? mapStat(rows[0] as Record<string, unknown>) : null;
  },
  async getStats(userId, questionIds) {
    if (!questionIds.length) return [];
    await assertSchema();
    const rows = await db()`select * from question_stats where user_id = ${userId}
      and question_id in (select jsonb_array_elements_text(${JSON.stringify(questionIds)}::text::jsonb))`;
    return rows.map(row => mapStat(row as Record<string, unknown>));
  },
  async listStats(userId) {
    await assertSchema();
    const rows = await db()`select * from question_stats where user_id = ${userId}`;
    return rows.map((r) => mapStat(r as Record<string, unknown>));
  },
  async addExam(row: ExamRow) {
    await assertSchema();
    const rows = await db()`insert into exams (id, user_id, mode, score, correct_count, total, at)
      values (${row.id}, ${row.userId}, ${row.mode}, ${row.score}, ${row.correctCount}, ${row.total}, ${row.at})
      on conflict (id) do nothing
      returning id`;
    return rows.length > 0;
  },
  async listExams(userId) {
    await assertSchema();
    const rows = await db()`select * from exams where user_id = ${userId} order by at desc`;
    return rows.map((r) => {
      const row = r as Record<string, unknown>;
      return {
        id: String(row.id),
        userId: String(row.user_id),
        mode: String(row.mode),
        score: Number(row.score),
        correctCount: Number(row.correct_count),
        total: Number(row.total),
        at: iso(row.at) as string,
      };
    });
  },
  async countExamsByMode(userId) {
    await assertSchema();
    const rows = await db()`select mode, count(*) as total from exams where user_id = ${userId} group by mode`;
    return Object.fromEntries(rows.map(row => [String(row.mode), Number(row.total)]));
  },
  async aiCount(userId, day) {
    await assertSchema();
    const rows = await db()`select n from ai_usage where user_id = ${userId} and day = ${day} limit 1`;
    return rows[0] ? Number((rows[0] as { n: number }).n) : 0;
  },
  async bumpAi(userId, day) {
    await assertSchema();
    await db()`insert into ai_usage (user_id, day, n) values (${userId}, ${day}, 1)
      on conflict (user_id, day) do update set n = ai_usage.n + 1, updated_at = now()
      where ai_usage.user_id = excluded.user_id`;
    return this.aiCount(userId, day);
  },
  async consumeAiQuota(userId, day, limit) {
    await assertSchema();
    const rows = await db()`
      insert into ai_usage (user_id, day, n)
      values (${userId}, ${day}, 1)
      on conflict (user_id, day) do update
        set n = ai_usage.n + 1, updated_at = now()
        where ai_usage.n < ${limit}
      returning n
    `;
    if (rows[0]) {
      const used = Number((rows[0] as { n: number }).n);
      return { ok: true, used, limit, remaining: Math.max(0, limit - used) };
    }
    const used = await this.aiCount(userId, day);
    return { ok: false, used, limit, remaining: 0 };
  },
  async consumeSiteQuota(scope, day, limit) {
    await assertSchema();
    const token = randomUUID();
    const id = `${day}:${token}`;
    const like = `${day}:%`;
    return db().begin(async (sql) => {
      await sql`select pg_advisory_xact_lock(881120, hashtext(${`${scope}:${day}`}))`;
      const counted = await sql`select count(*)::int as n from webhooks where provider = ${scope} and id like ${like}`;
      const used = Number((counted[0] as { n: number }).n);
      if (used >= limit) return { ok: false, token: null, used };
      await sql`insert into webhooks (id, provider, at) values (${id}, ${scope}, ${new Date().toISOString()})`;
      return { ok: true, token, used: used + 1 };
    });
  },
  async releaseSiteQuota(scope, day, token) {
    await assertSchema();
    await db()`delete from webhooks where provider = ${scope} and id = ${`${day}:${token}`}`;
  },
  async seenWebhook(id, provider) {
    await assertSchema();
    const inserted = await db()`
      insert into webhooks (id, provider, at)
      values (${id}, ${provider}, ${new Date().toISOString()})
      on conflict (provider, id) do nothing
      returning id
    `;
    return inserted.length === 0;
  },
  async listMailUsers() {
    await assertSchema();
    const rows = await db()`
      select * from users
      where email_verified = true
        and deleted_at is null
        and (email_daily = true or email_weekly = true or email_exam = true)
    `;
    return rows.map((r) => mapUser(r as Record<string, unknown>));
  },
  async claimEmailSend(userId, emailType, periodKey) {
    await assertSchema();
    const id = randomUUID();
    const inserted = await db()`
      insert into email_logs (id, user_id, email_type, period_key, status)
      values (${id}, ${userId}, ${emailType}, ${periodKey}, 'sending')
      on conflict (user_id, email_type, period_key) do nothing
      returning id
    `;
    return inserted.length > 0;
  },
  async finalizeEmailSend(userId, emailType, periodKey, result) {
    await assertSchema();
    if (result.status === "failed") {
      await db()`
        delete from email_logs
        where user_id = ${userId} and email_type = ${emailType} and period_key = ${periodKey} and status = 'sending'
      `;
      return;
    }
    await db()`
      update email_logs
      set status = 'sent',
          resend_message_id = ${result.messageId || null},
          sent_at = ${new Date().toISOString()}
      where user_id = ${userId} and email_type = ${emailType} and period_key = ${periodKey}
    `;
  },
  async getStateEntitlement(userId, state) {
    await assertSchema();
    const rows = await db()`
      select * from entitlements
      where user_id = ${userId}
        and state = ${state}
        and status = 'active'
        and starts_at <= now()
        and (expires_at is null or expires_at > now())
      order by expires_at desc nulls first
      limit 1
    `;
    return rows[0] ? mapEntitlement(rows[0] as Record<string, unknown>) : null;
  },
  async getLatestStateExpiry(userId, state) {
    await assertSchema();
    const rows = await db()`
      select max(expires_at) as expires_at
      from entitlements
      where user_id = ${userId} and state = ${state} and status = 'active'
    `;
    const v = rows[0]?.expires_at;
    if (!v) return null;
    return v instanceof Date ? v : new Date(String(v));
  },
  async listEntitlements(userId) {
    await assertSchema();
    const rows = await db()`
      select * from entitlements
      where user_id = ${userId}
      order by expires_at asc
    `;
    return rows.map((row) => mapEntitlement(row as Record<string, unknown>));
  },
  async getArizonaEntitlement(userId) {
    await assertSchema();
    const rows = await db()`
      select * from entitlements
      where user_id = ${userId}
        and state = 'AZ'
        and status = 'active'
        and starts_at <= now()
        and (expires_at is null or expires_at > now())
      order by expires_at desc nulls first
      limit 1
    `;
    return rows[0] ? mapEntitlement(rows[0] as Record<string, unknown>) : null;
  },
  async listActiveArizonaEntitlements(userId) {
    await assertSchema();
    const rows = await db()`
      select * from entitlements
      where user_id = ${userId}
        and state = 'AZ'
        and status = 'active'
        and starts_at <= now()
        and (expires_at is null or expires_at > now())
      order by starts_at asc
    `;
    return rows.map((r) => mapEntitlement(r as Record<string, unknown>));
  },
  async getLatestArizonaExpiry(userId) {
    await assertSchema();
    const rows = await db()`
      select max(expires_at) as expires_at
      from entitlements
      where user_id = ${userId} and state = 'AZ' and status = 'active'
    `;
    const v = rows[0]?.expires_at;
    if (!v) return null;
    return v instanceof Date ? v : new Date(String(v));
  },
  async getEntitlementByProviderOrder(provider, providerOrderId) {
    await assertSchema();
    const rows = await db()`
      select * from entitlements
      where provider = ${provider} and provider_order_id = ${providerOrderId}
      limit 1
    `;
    return rows[0] ? mapEntitlement(rows[0] as Record<string, unknown>) : null;
  },
  async insertEntitlement(row) {
    await assertSchema();
    const id = randomUUID();
    const now = new Date().toISOString();
    const inserted = await db()`
      with account as (
        select id, deleted_at from users where id = ${row.userId} for update
      )
      insert into entitlements (
        id, user_id, product_code, state, status, starts_at, expires_at,
        provider, provider_order_id, provider_customer_id, created_at, updated_at
      )
      select ${id}, account.id, ${row.productCode}, ${row.state},
        case when account.deleted_at is not null and ${row.status}::text = 'active'
          then 'revoked' else ${row.status}::text end,
        ${row.startsAt}::timestamptz, ${row.expiresAt}::timestamptz, ${row.provider}, ${row.providerOrderId},
        ${row.providerCustomerId}, ${now}::timestamptz, ${now}::timestamptz
      from account
      on conflict (provider, provider_order_id) do nothing
      returning *
    `;
    if (inserted[0]) return mapEntitlement(inserted[0]);
    const existing = await this.getEntitlementByProviderOrder(row.provider, row.providerOrderId);
    if (!existing) throw new Error("entitlement_missing");
    return existing;
  },
  async setEntitlementStatus(userId, provider, providerOrderId, status) {
    await assertSchema();
    await db()`
      update entitlements
      set status = ${status}, updated_at = ${new Date().toISOString()}
      where user_id = ${userId} and provider = ${provider} and provider_order_id = ${providerOrderId}
    `;
  },
  async revokeActiveEntitlements(userId) {
    await assertSchema();
    const rows = await db()`
      update entitlements
      set status = 'revoked', updated_at = ${new Date().toISOString()}
      where user_id = ${userId} and status = 'active'
      returning id
    `;
    return rows.length;
  },
  async deleteTokensForUser(userId, type) {
    await assertSchema();
    if (type) await db()`delete from tokens where user_id = ${userId} and type = ${type}`;
    else await db()`delete from tokens where user_id = ${userId}`;
  },
  async getStudyPlan(userId, state) {
    await assertSchema();
    const rows = await db()`select document from study_plans where user_id = ${userId} and state = ${state} limit 1`;
    const row = rows[0] as { document?: unknown } | undefined;
    if (!row) return null;
    const document = typeof row.document === "string" ? JSON.parse(row.document) : row.document;
    return { userId, state, document };
  },
  async saveStudyPlan(row) {
    await assertSchema();
    const document = JSON.stringify(row.document);
    await db()`insert into study_plans (user_id, state, document)
      values (${row.userId}, ${row.state}, ${document})
      on conflict (user_id, state) do update set document = excluded.document, updated_at = now()`;
  },
  async clearLearningData(userId) {
    await assertSchema();
    await db()`delete from question_stats where user_id = ${userId}`;
    await db()`delete from answer_attempts where user_id = ${userId}`;
    await db()`delete from study_plans where user_id = ${userId}`;
    await db()`delete from exams where user_id = ${userId}`;
    await db()`delete from ai_usage where user_id = ${userId}`;
    await db()`delete from email_logs where user_id = ${userId}`;
  },
  async getTombstone(emailHmac) {
    await assertSchema();
    const rows = await db()`select * from account_deletion_tombstones where email_hmac = ${emailHmac} limit 1`;
    const r = rows[0] as Record<string, unknown> | undefined;
    if (!r) return null;
    return {
      emailHmac: String(r.email_hmac),
      deletedAt: iso(r.deleted_at) as string,
      newcomerUsedOrIneligible: Boolean(r.newcomer_used_or_ineligible),
      referralDiscountUsedOrIneligible: Boolean(r.referral_discount_used_or_ineligible),
      hadPaidOrder: Boolean(r.had_paid_order),
    };
  },
  async upsertTombstone(row: AccountDeletionTombstone) {
    await assertSchema();
    await db()`
      insert into account_deletion_tombstones (
        email_hmac, deleted_at, newcomer_used_or_ineligible, referral_discount_used_or_ineligible, had_paid_order
      ) values (
        ${row.emailHmac}, ${row.deletedAt}, ${row.newcomerUsedOrIneligible}, ${row.referralDiscountUsedOrIneligible}, ${row.hadPaidOrder}
      )
      on conflict (email_hmac) do update set
        deleted_at = excluded.deleted_at,
        newcomer_used_or_ineligible = true,
        referral_discount_used_or_ineligible = account_deletion_tombstones.referral_discount_used_or_ineligible or excluded.referral_discount_used_or_ineligible,
        had_paid_order = account_deletion_tombstones.had_paid_order or excluded.had_paid_order
    `;
  },
};

function mapEntitlement(r: Record<string, unknown>): EntitlementRow {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    productCode: String(r.product_code),
    state: String(r.state),
    status: r.status as EntitlementRow["status"],
    startsAt: iso(r.starts_at) as string,
    expiresAt: iso(r.expires_at),
    provider: String(r.provider),
    providerOrderId: String(r.provider_order_id),
    providerCustomerId: r.provider_customer_id ? String(r.provider_customer_id) : null,
    createdAt: iso(r.created_at) as string,
    updatedAt: iso(r.updated_at) as string,
  };
}
