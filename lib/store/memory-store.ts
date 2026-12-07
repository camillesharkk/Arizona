import { randomUUID } from "crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import type {
  AccountDeletionTombstone,
  EmailType,
  EntitlementRow,
  EntitlementStatus,
  ExamRow,
  GuestExamRow,
  QuestionStat,
  Store,
  TokenRow,
  UserRow,
} from "./types.ts";

type Mem = {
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

function empty(): Mem {
  return {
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
  };
}

const locks = new Map<string, Promise<void>>();

async function withLock<T>(key: string, fn: () => T | Promise<T>): Promise<T> {
  const prev = locks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((r) => {
    release = r;
  });
  locks.set(key, prev.then(() => next));
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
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

export function createMemoryStore(): Store {
  const committed = empty();
  const scope = new AsyncLocalStorage<Mem>();
  const lock = `memory-store:${randomUUID()}`;
  const db = new Proxy(committed, {
    get: (_target, key) => Reflect.get(scope.getStore() || committed, key),
    set: (_target, key, value) => Reflect.set(scope.getStore() || committed, key, value),
  });
  const methods: Store = {
    async getGuestExam(owner, state) {
      return db.guestExams.find(row => row.owner === owner && row.state === state) ?? null;
    },
    async reserveGuestExam(row) {
      const existing = db.guestExams.find(item => item.owner === row.owner && item.state === row.state);
      if (existing) return existing;
      const created = { ...row, result: null };
      db.guestExams.push(created);
      return created;
    },
    async finishGuestExam(owner, state, examId, result) {
      const row = db.guestExams.find(item => item.owner === owner && item.state === state);
      if (!row || row.examId !== examId) throw new Error("invalid_exam");
      const duplicate = Boolean(row.result);
      if (!duplicate) row.result = result;
      return { row, duplicate };
    },
    async accountTransaction(_userId, action) {
      if (scope.getStore() !== committed) return action(store);
      const staged = structuredClone(committed);
      const result = await scope.run(staged, () => action(store));
      Object.assign(committed, staged);
      return result;
    },
    learningTransaction(userId, action) {
      return store.accountTransaction(userId, action);
    },
    async getUserByEmail(email) {
      return db.users.find((u) => u.email === email && !u.deletedAt) ?? null;
    },
    async getUserById(id) {
      return db.users.find((u) => u.id === id) ?? null;
    },
    async createUser(data) {
      if (db.users.some((u) => u.email === data.email && !u.deletedAt)) throw new Error("email_taken");
      const user = freshUser(data.email, data.passwordHash, data.name);
      db.users.push(user);
      return user;
    },
    async updateUser(id, patch) {
      const i = db.users.findIndex((u) => u.id === id);
      if (i < 0) throw new Error("not_found");
      db.users[i] = { ...db.users[i], ...patch, id };
      return db.users[i];
    },
    async updatePlanCache(userId, plan) {
      const index = db.users.findIndex((user) => user.id === userId && !user.deletedAt);
      if (index >= 0) db.users[index] = { ...db.users[index], ...plan };
    },
    async putToken(row) {
      db.tokens = db.tokens.filter((t) => !(t.userId === row.userId && t.type === row.type));
      db.tokens.push(row);
    },
    async takeToken(token, type) {
      const i = db.tokens.findIndex((t) => t.token === token && t.type === type);
      if (i < 0) return null;
      const row = db.tokens[i];
      db.tokens.splice(i, 1);
      if (new Date(row.expiresAt) < new Date()) return null;
      return row;
    },
    async upsertStat(stat) {
      const i = db.stats.findIndex((s) => s.userId === stat.userId && s.questionId === stat.questionId);
      if (i < 0) db.stats.push(stat);
      else db.stats[i] = { ...stat, userId: db.stats[i].userId };
      return stat;
    },
    async updateReviewStat(userId, questionId, patch) {
      const stat = db.stats.find((s) => s.userId === userId && s.questionId === questionId);
      if (!stat) return null;
      Object.assign(stat, patch);
      return stat;
    },
    async claimAttempt(userId, attemptId, questionId) {
      if (db.attempts.some((item) => item.userId === userId && item.attemptId === attemptId)) return false;
      db.attempts.push({ userId, attemptId, questionId });
      return true;
    },
    async getStat(userId, questionId) {
      return db.stats.find((s) => s.userId === userId && s.questionId === questionId) ?? null;
    },
    async listStats(userId) {
      return db.stats.filter((s) => s.userId === userId);
    },
    async addExam(row) {
      if (db.exams.some((exam) => exam.id === row.id)) return false;
      db.exams.push(row);
      return true;
    },
    async listExams(userId) {
      return db.exams.filter((e) => e.userId === userId);
    },
    async countExamsByMode(userId) {
      const counts = new Map<string, number>();
      for (const exam of db.exams) {
        if (exam.userId === userId) counts.set(exam.mode, (counts.get(exam.mode) ?? 0) + 1);
      }
      return Object.fromEntries(counts);
    },
    async aiCount(userId, day) {
      return db.ai.find((a) => a.userId === userId && a.day === day)?.n ?? 0;
    },
    async bumpAi(userId, day) {
      const row = db.ai.find((a) => a.userId === userId && a.day === day);
      if (!row) {
        db.ai.push({ userId, day, n: 1 });
        return 1;
      }
      row.n += 1;
      return row.n;
    },
    async consumeAiQuota(userId, day, limit) {
      return withLock(`ai:${userId}:${day}`, () => {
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
    async consumeSiteQuota(scope, day, limit) {
      return withLock(`site:${scope}:${day}`, () => {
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
    async releaseSiteQuota(scope, day, token) {
      return withLock(`site:${scope}:${day}`, () => {
        const row = db.siteQuota.find((a) => a.scope === scope && a.day === day);
        if (!row || !row.tokens.includes(token)) return;
        row.tokens = row.tokens.filter((t) => t !== token);
        row.n = Math.max(0, row.n - 1);
      });
    },
    async seenWebhook(id, provider) {
      const key = `${provider}:${id}`;
      if (db.webhooks.includes(key)) return true;
      db.webhooks.push(key);
      return false;
    },
    async listMailUsers() {
      return db.users.filter((u) => !u.deletedAt && u.emailVerified && (u.emailDaily || u.emailWeekly || u.emailExam));
    },
    async claimEmailSend(userId, emailType, periodKey) {
      if (db.emailLogs.some((l) => l.userId === userId && l.emailType === emailType && l.periodKey === periodKey)) {
        return false;
      }
      db.emailLogs.push({ userId, emailType, periodKey, status: "sending" });
      return true;
    },
    async finalizeEmailSend(userId, emailType, periodKey, result) {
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
    },
    async getStateEntitlement(userId, state) {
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
      const times = db.entitlements
        .filter((e) => e.userId === userId && e.state === state && e.status === "active")
        .flatMap((e) => e.expiresAt === null ? [] : [Date.parse(e.expiresAt)]);
      if (!times.length) return null;
      return new Date(Math.max(...times));
    },
    async listEntitlements(userId) {
      return db.entitlements.filter((e) => e.userId === userId);
    },
    async getArizonaEntitlement(userId) {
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
      const times = db.entitlements
        .filter((e) => e.userId === userId && e.state === "AZ" && e.status === "active")
        .flatMap((e) => e.expiresAt === null ? [] : [Date.parse(e.expiresAt)]);
      if (!times.length) return null;
      return new Date(Math.max(...times));
    },
    async getEntitlementByProviderOrder(provider, providerOrderId) {
      return db.entitlements.find((e) => e.provider === provider && e.providerOrderId === providerOrderId) ?? null;
    },
    async insertEntitlement(row) {
      const dup = db.entitlements.find((e) => e.provider === row.provider && e.providerOrderId === row.providerOrderId);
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
    },
    async setEntitlementStatus(userId, provider, providerOrderId, status: EntitlementStatus) {
      const e = db.entitlements.find(
        (x) => x.userId === userId && x.provider === provider && x.providerOrderId === providerOrderId
      );
      if (e) {
        e.status = status;
        e.updatedAt = new Date().toISOString();
      }
    },
    async revokeActiveEntitlements(userId) {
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
    },
    async deleteTokensForUser(userId, type) {
      db.tokens = db.tokens.filter((t) => t.userId !== userId || (type && t.type !== type));
    },
    async getStudyPlan(userId, state) {
      return db.studyPlans.find((item) => item.userId === userId && item.state === state) ?? null;
    },
    async saveStudyPlan(row) {
      const index = db.studyPlans.findIndex((item) => item.userId === row.userId && item.state === row.state);
      if (index < 0) db.studyPlans.push(row);
      else db.studyPlans[index] = row;
    },
    async clearLearningData(userId) {
      db.stats = db.stats.filter((s) => s.userId !== userId);
      db.attempts = db.attempts.filter((item) => item.userId !== userId);
      db.studyPlans = db.studyPlans.filter((item) => item.userId !== userId);
      db.exams = db.exams.filter((e) => e.userId !== userId);
      db.ai = db.ai.filter((a) => a.userId !== userId);
      db.emailLogs = db.emailLogs.filter((l) => l.userId !== userId);
    },
    async getTombstone(emailHmac) {
      return db.tombstones.find((t) => t.emailHmac === emailHmac) ?? null;
    },
    async upsertTombstone(row) {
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
    },
  };
  // Serialize this in-memory backend's methods, including callers outside a learning transaction.
  const store: Store = new Proxy(methods, {
    get(target, key) {
      const method = Reflect.get(target, key);
      if (typeof method !== "function") return method;
      return (...args: unknown[]) => scope.getStore()
        ? method.apply(store, args)
        : withLock(lock, () => scope.run(committed, () => method.apply(store, args)));
    },
  });
  return store;
}
