import { mkdir, readFile, writeFile, rename } from "fs/promises";
import { AsyncLocalStorage } from "node:async_hooks";
import { setTimeout as delay } from "node:timers/promises";
import path from "path";
import { randomUUID } from "crypto";
import { migrateReviewFields } from "../review-schedule.ts";
import type { AccountDeletionTombstone, EmailType, EntitlementRow, EntitlementStatus, ExamRow, GuestExamRow, QuestionStat, Store, TokenRow, UserRow } from "./types";

type FileDb = {
  guestExams: GuestExamRow[];
  users: UserRow[];
  tokens: TokenRow[];
  stats: QuestionStat[];
  attempts: { userId: string; attemptId: string; questionId: string }[];
  exams: ExamRow[];
  ai: { userId: string; day: string; n: number }[];
  siteQuota: { scope: string; day: string; n: number; tokens: string[] }[];
  webhooks: string[];
  emailLogs: { userId: string; emailType: EmailType; periodKey: string; status: string; messageId?: string | null }[];
  entitlements: EntitlementRow[];
  tombstones: AccountDeletionTombstone[];
  studyPlans: { userId: string; state: string; document: unknown }[];
};

const empty = (): FileDb => ({
  guestExams: [],
  users: [],
  tokens: [],
    stats: [],
    attempts: [],
    exams: [],
  ai: [],
  siteQuota: [],
  webhooks: [],
  emailLogs: [],
  entitlements: [],
    tombstones: [],
    studyPlans: [],
});

const filePath = () => path.join(process.env.NOTARY_DATA_DIR || path.join(process.cwd(), ".data"), "store.json");
let queue: Promise<void> = Promise.resolve();
const learningDb = new AsyncLocalStorage<FileDb>();

async function load(): Promise<FileDb> {
  const transaction = learningDb.getStore();
  if (transaction) return transaction;
  try {
    const raw = await readFile(filePath(), "utf8");
    const parsed = { ...empty(), ...JSON.parse(raw) } as FileDb;
    if (!Array.isArray(parsed.siteQuota)) parsed.siteQuota = [];
    if (!Array.isArray(parsed.attempts)) parsed.attempts = [];
    if (!Array.isArray(parsed.studyPlans)) parsed.studyPlans = [];
    const now = new Date().toISOString();
    parsed.stats = parsed.stats.map((stat) => migrateReviewFields({
      ...stat,
      reviewCount: stat.reviewCount ?? 0,
      consecutiveCorrect: stat.consecutiveCorrect ?? 0,
      reviewStage: stat.reviewStage ?? 0,
      lastWrongAt: stat.lastWrongAt ?? null,
      lastReviewedAt: stat.lastReviewedAt ?? null,
      nextReviewAt: stat.nextReviewAt ?? null,
      state: stat.state || "AZ",
    }, now));
    return parsed;
  } catch {
    return empty();
  }
}

async function save(db: FileDb) {
  await mkdir(path.dirname(filePath()), { recursive: true });
  const temporary = `${filePath()}.${randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(db, null, 2));
  for (let attempt = 0; ; attempt += 1) {
    try {
      await rename(temporary, filePath());
      break;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code || "";
      if (attempt >= 5 || !["EPERM", "EACCES", "EBUSY"].includes(code)) throw error;
      await delay(50 * 2 ** attempt);
    }
  }
}

function mutate<T>(fn: (db: FileDb) => Promise<T> | T): Promise<T> {
  const transaction = learningDb.getStore();
  if (transaction) return Promise.resolve().then(() => fn(transaction));
  const run = queue.then(async () => {
    const db = await load();
    const result = await fn(db);
    await save(db);
    return result;
  });
  queue = run.then(() => undefined).catch(() => undefined);
  return run;
}

function normalizeUser(u: UserRow): UserRow {
  return {
    ...u,
    emailVerifiedAt: u.emailVerifiedAt ?? null,
    deletedAt: u.deletedAt ?? null,
  };
}

function freshUser(email: string, passwordHash: string, name: string | null): UserRow {
  return {
    id: randomUUID(),
    email,
    passwordHash,
    name,
    emailVerified: false,
    emailVerifiedAt: null,
    deletedAt: null,
    plan: "free",
    planStatus: "active",
    planExpiresAt: null,
    billingCustomerId: null,
    billingSubscriptionId: null,
    emailDaily: false,
    emailWeekly: false,
    emailExam: false,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
    lastStudyAt: null,
    streakDays: 0,
    lastStudyDate: null,
    bestScore: null,
    examDate: null,
  };
}

export const fileStore: Store = {
  async getGuestExam(owner, state) {
    return (await load()).guestExams.find(row => row.owner === owner && row.state === state) ?? null;
  },
  reserveGuestExam(row) {
    return mutate(db => {
      const existing = db.guestExams.find(item => item.owner === row.owner && item.state === row.state);
      if (existing) return existing;
      const created = { ...row, result: null };
      db.guestExams.push(created);
      return created;
    });
  },
  finishGuestExam(owner, state, examId, result) {
    return mutate(db => {
      const row = db.guestExams.find(item => item.owner === owner && item.state === state);
      if (!row || row.examId !== examId) throw new Error("invalid_exam");
      const duplicate = Boolean(row.result);
      if (!duplicate) row.result = result;
      return { row, duplicate };
    });
  },
  accountTransaction(_userId, action) {
    return mutate(db => learningDb.run(db, () => action(fileStore)));
  },
  learningTransaction(userId, action) {
    return fileStore.accountTransaction(userId, action);
  },
  async getUserByEmail(email) {
    const db = await load();
    const user = db.users.find((u) => u.email === email && !u.deletedAt);
    return user ? normalizeUser(user) : null;
  },
  async getUserById(id) {
    const db = await load();
    const user = db.users.find((u) => u.id === id);
    return user ? normalizeUser(user) : null;
  },
  createUser(data) {
    return mutate((db) => {
      if (db.users.some((u) => u.email === data.email && !u.deletedAt)) throw new Error("email_taken");
      const user = freshUser(data.email, data.passwordHash, data.name);
      db.users.push(user);
      return user;
    });
  },
  updateUser(id, patch) {
    return mutate((db) => {
      const i = db.users.findIndex((u) => u.id === id);
      if (i < 0) throw new Error("not_found");
      db.users[i] = normalizeUser({ ...db.users[i], ...patch, id });
      return db.users[i];
    });
  },
  updatePlanCache(userId, plan) {
    return mutate((db) => {
      const index = db.users.findIndex((user) => user.id === userId && !user.deletedAt);
      if (index >= 0) db.users[index] = { ...db.users[index], ...plan };
    });
  },
  putToken(row) {
    return mutate((db) => {
      db.tokens = db.tokens.filter((t) => !(t.userId === row.userId && t.type === row.type));
      db.tokens.push(row);
    });
  },
  takeToken(token, type) {
    return mutate((db) => {
      const i = db.tokens.findIndex((t) => t.token === token && t.type === type);
      if (i < 0) return null;
      const row = db.tokens[i];
      db.tokens.splice(i, 1);
      if (new Date(row.expiresAt) < new Date()) return null;
      return row;
    });
  },
  upsertStat(stat) {
    return mutate((db) => {
      const i = db.stats.findIndex((s) => s.userId === stat.userId && s.questionId === stat.questionId);
      if (i < 0) db.stats.push(stat);
      else db.stats[i] = { ...stat, userId: db.stats[i].userId };
      return stat;
    });
  },
  updateReviewStat(userId, questionId, patch) {
    return mutate((db) => {
      const stat = db.stats.find((s) => s.userId === userId && s.questionId === questionId);
      if (!stat) return null;
      Object.assign(stat, patch);
      return stat;
    });
  },
  claimAttempt(userId, attemptId, questionId) {
    return mutate((db) => {
      if (db.attempts.some((item) => item.userId === userId && item.attemptId === attemptId)) return false;
      db.attempts.push({ userId, attemptId, questionId });
      return true;
    });
  },
  async getStat(userId, questionId) {
    const db = await load();
    return db.stats.find((s) => s.userId === userId && s.questionId === questionId) ?? null;
  },
  async listStats(userId) {
    const db = await load();
    return db.stats.filter((s) => s.userId === userId);
  },
  addExam(row) {
    return mutate((db) => {
      if (db.exams.some((exam) => exam.id === row.id)) return false;
      db.exams.push(row);
      return true;
    });
  },
  async listExams(userId) {
    const db = await load();
    return db.exams.filter((e) => e.userId === userId).sort((a, b) => b.at.localeCompare(a.at));
  },
  async countExamsByMode(userId) {
    const db = await load();
    const counts = new Map<string, number>();
    for (const exam of db.exams) {
      if (exam.userId === userId) counts.set(exam.mode, (counts.get(exam.mode) ?? 0) + 1);
    }
    return Object.fromEntries(counts);
  },
  async aiCount(userId, day) {
    const db = await load();
    return db.ai.find((a) => a.userId === userId && a.day === day)?.n ?? 0;
  },
  bumpAi(userId, day) {
    return mutate((db) => {
      const row = db.ai.find((a) => a.userId === userId && a.day === day);
      if (!row) {
        db.ai.push({ userId, day, n: 1 });
        return 1;
      }
      row.n += 1;
      return row.n;
    });
  },
  consumeAiQuota(userId, day, limit) {
    return mutate((db) => {
      const row = db.ai.find((a) => a.userId === userId && a.day === day);
      const used = row?.n ?? 0;
      if (used >= limit) return { ok: false, used, limit, remaining: 0 };
      if (!row) {
        db.ai.push({ userId, day, n: 1 });
        return { ok: true, used: 1, limit, remaining: Math.max(0, limit - 1) };
      }
      row.n += 1;
      return { ok: true, used: row.n, limit, remaining: Math.max(0, limit - row.n) };
    });
  },
  consumeSiteQuota(scope, day, limit) {
    return mutate((db) => {
      const row = db.siteQuota.find((a) => a.scope === scope && a.day === day);
      const used = row?.n ?? 0;
      if (used >= limit) return { ok: false, token: null, used };
      const token = randomUUID();
      if (!row) {
        db.siteQuota.push({ scope, day, n: 1, tokens: [token] });
        return { ok: true, token, used: 1 };
      }
      row.n += 1;
      row.tokens.push(token);
      return { ok: true, token, used: row.n };
    });
  },
  releaseSiteQuota(scope, day, token) {
    return mutate((db) => {
      const row = db.siteQuota.find((a) => a.scope === scope && a.day === day);
      if (!row || !row.tokens.includes(token)) return;
      row.tokens = row.tokens.filter((t) => t !== token);
      row.n = Math.max(0, row.n - 1);
    });
  },
  seenWebhook(id, provider) {
    return mutate((db) => {
      const key = `${provider}:${id}`;
      if (db.webhooks.includes(key)) return true;
      db.webhooks.push(key);
      return false;
    });
  },
  async listMailUsers() {
    const db = await load();
    return db.users
      .filter((u) => !u.deletedAt && u.emailVerified && (u.emailDaily || u.emailWeekly || u.emailExam))
      .map(normalizeUser);
  },
  claimEmailSend(userId, emailType, periodKey) {
    return mutate((db) => {
      const exists = db.emailLogs.some(
        (l) => l.userId === userId && l.emailType === emailType && l.periodKey === periodKey
      );
      if (exists) return false;
      db.emailLogs.push({ userId, emailType, periodKey, status: "sending" });
      return true;
    });
  },
  finalizeEmailSend(userId, emailType, periodKey, result) {
    return mutate((db) => {
      const i = db.emailLogs.findIndex(
        (l) => l.userId === userId && l.emailType === emailType && l.periodKey === periodKey
      );
      if (i < 0) return;
      if (result.status === "failed") {
        db.emailLogs.splice(i, 1);
        return;
      }
      db.emailLogs[i].status = "sent";
      db.emailLogs[i].messageId = result.messageId || null;
    });
  },
  async getStateEntitlement(userId, state) {
    const db = await load();
    const now = Date.now();
    return (
      db.entitlements.find(
        (e) =>
          e.userId === userId &&
          e.state === state &&
          e.status === "active" &&
          new Date(e.startsAt).getTime() <= now &&
          (e.expiresAt === null || Date.parse(e.expiresAt) > now)
      ) ?? null
    );
  },
  async getLatestStateExpiry(userId, state) {
    const db = await load();
    const times = db.entitlements
      .filter((e) => e.userId === userId && e.state === state && e.status === "active")
      .flatMap((e) => e.expiresAt === null ? [] : [Date.parse(e.expiresAt)]);
    if (!times.length) return null;
    return new Date(Math.max(...times));
  },
  async listEntitlements(userId) {
    const db = await load();
    return db.entitlements.filter((e) => e.userId === userId);
  },
  async getArizonaEntitlement(userId) {
    const db = await load();
    const now = Date.now();
    return (
      db.entitlements.find(
        (e) =>
          e.userId === userId &&
          e.state === "AZ" &&
          e.status === "active" &&
          new Date(e.startsAt).getTime() <= now &&
          (e.expiresAt === null || Date.parse(e.expiresAt) > now)
      ) ?? null
    );
  },
  async listActiveArizonaEntitlements(userId) {
    const db = await load();
    const now = Date.now();
    return db.entitlements.filter(
      (e) =>
        e.userId === userId &&
        e.state === "AZ" &&
        e.status === "active" &&
        new Date(e.startsAt).getTime() <= now &&
        (e.expiresAt === null || Date.parse(e.expiresAt) > now)
    );
  },
  async getLatestArizonaExpiry(userId) {
    const db = await load();
    const times = db.entitlements
      .filter((e) => e.userId === userId && e.state === "AZ" && e.status === "active")
      .flatMap((e) => e.expiresAt === null ? [] : [Date.parse(e.expiresAt)]);
    if (!times.length) return null;
    return new Date(Math.max(...times));
  },
  async getEntitlementByProviderOrder(provider, providerOrderId) {
    const db = await load();
    return db.entitlements.find((e) => e.provider === provider && e.providerOrderId === providerOrderId) ?? null;
  },
  insertEntitlement(row) {
    return mutate((db) => {
      const dup = db.entitlements.find(
        (e) => e.provider === row.provider && e.providerOrderId === row.providerOrderId
      );
      if (dup) return dup;
      const now = new Date().toISOString();
      const deleted = db.users.find((user) => user.id === row.userId)?.deletedAt;
      const next: EntitlementRow = {
        ...row,
        status: deleted && row.status === "active" ? "revoked" : row.status,
        id: randomUUID(),
        createdAt: now,
        updatedAt: now,
      };
      db.entitlements.push(next);
      return next;
    });
  },
  setEntitlementStatus(userId, provider, providerOrderId, status: EntitlementStatus) {
    return mutate((db) => {
      const e = db.entitlements.find(
        (x) => x.userId === userId && x.provider === provider && x.providerOrderId === providerOrderId
      );
      if (e) {
        e.status = status;
        e.updatedAt = new Date().toISOString();
      }
    });
  },
  revokeActiveEntitlements(userId) {
    return mutate((db) => {
      const at = new Date().toISOString();
      let n = 0;
      for (const e of db.entitlements) {
        if (e.userId === userId && e.status === "active") {
          e.status = "revoked";
          e.updatedAt = at;
          n += 1;
        }
      }
      return n;
    });
  },
  deleteTokensForUser(userId, type) {
    return mutate((db) => {
      db.tokens = db.tokens.filter((t) => t.userId !== userId || (type && t.type !== type));
    });
  },
  getStudyPlan(userId, state) {
    return load().then((db) => db.studyPlans.find((item) => item.userId === userId && item.state === state) ?? null);
  },
  saveStudyPlan(row) {
    return mutate((db) => {
      const index = db.studyPlans.findIndex((item) => item.userId === row.userId && item.state === row.state);
      if (index < 0) db.studyPlans.push(row);
      else db.studyPlans[index] = row;
    });
  },
  clearLearningData(userId) {
    return mutate((db) => {
      db.stats = db.stats.filter((s) => s.userId !== userId);
      db.attempts = db.attempts.filter((item) => item.userId !== userId);
      db.studyPlans = db.studyPlans.filter((item) => item.userId !== userId);
      db.exams = db.exams.filter((e) => e.userId !== userId);
      db.ai = db.ai.filter((a) => a.userId !== userId);
      db.emailLogs = db.emailLogs.filter((l) => l.userId !== userId);
    });
  },
  async getTombstone(emailHmac) {
    const db = await load();
    return db.tombstones.find((t) => t.emailHmac === emailHmac) ?? null;
  },
  upsertTombstone(row) {
    return mutate((db) => {
      const i = db.tombstones.findIndex((t) => t.emailHmac === row.emailHmac);
      if (i < 0) db.tombstones.push(row);
      else {
        db.tombstones[i] = {
          ...row,
          newcomerUsedOrIneligible: true,
          referralDiscountUsedOrIneligible:
            db.tombstones[i].referralDiscountUsedOrIneligible || row.referralDiscountUsedOrIneligible,
          hadPaidOrder: db.tombstones[i].hadPaidOrder || row.hadPaidOrder,
        };
      }
    });
  },
};
