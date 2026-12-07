export type Plan = "free" | "pro";

export type UserRow = {
  id: string;
  email: string;
  passwordHash: string;
  name: string | null;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  deletedAt: string | null;
  plan: Plan;
  planStatus: string;
  planExpiresAt: string | null;
  billingCustomerId: string | null;
  billingSubscriptionId: string | null;
  emailDaily: boolean;
  emailWeekly: boolean;
  emailExam: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  lastStudyAt: string | null;
  streakDays: number;
  lastStudyDate: string | null;
  bestScore: number | null;
  examDate: string | null;
};

export type AccountDeletionTombstone = {
  emailHmac: string;
  deletedAt: string;
  newcomerUsedOrIneligible: boolean;
  referralDiscountUsedOrIneligible: boolean;
  hadPaidOrder: boolean;
};

export type TokenRow = {
  token: string;
  type: "verify" | "reset";
  userId: string;
  expiresAt: string;
  /** Email the reset message was sent to. Missing on older tokens. */
  sentToEmail?: string | null;
};

export type QuestionStat = {
  questionVersion?: number;
  revisionHistory?: Omit<QuestionStat, "revisionHistory">[];
  userId: string;
  questionId: string;
  topic: string;
  bank: string;
  chapter: string;
  firstCorrect: boolean | null;
  lastCorrect: boolean | null;
  wrongCount: number;
  rightCount: number;
  reviewCount: number;
  consecutiveCorrect: number;
  reviewStage: number;
  lastWrongAt: string | null;
  lastReviewedAt: string | null;
  nextReviewAt: string | null;
  reviewPlan?: string | null;
  state: string;
  lastSelected: string | null;
  lastCorrectOption: string | null;
  firstAt: string | null;
  lastAt: string | null;
  mastered: boolean;
  favorited: boolean;
  savedForReview?: boolean;
  dailyStudyOnly?: boolean;
};

export type ExamRow = {
  id: string;
  userId: string;
  mode: string;
  score: number;
  correctCount: number;
  total: number;
  at: string;
};

export type WebhookRow = {
  id: string;
  provider: string;
  at: string;
};

export type EmailType = "daily" | "weekly" | "exam";

export type EntitlementStatus = "active" | "expired" | "refunded" | "revoked";

export type EntitlementRow = {
  id: string;
  userId: string;
  productCode: string;
  state: string;
  status: EntitlementStatus;
  startsAt: string;
  expiresAt: string | null;
  provider: string;
  providerOrderId: string;
  providerCustomerId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type GuestExamRow = {
  owner: string;
  state: string;
  examId: string;
  sitting: unknown;
  result: Omit<ExamRow, "userId"> | null;
};

export type Store = {
  getGuestExam(owner: string, state: string): Promise<GuestExamRow | null>;
  reserveGuestExam(row: Omit<GuestExamRow, "result">): Promise<GuestExamRow>;
  finishGuestExam(owner: string, state: string, examId: string, result: Omit<ExamRow, "userId">): Promise<{ row: GuestExamRow; duplicate: boolean }>;

  accountTransaction<T>(userId: string, action: (store: Store) => Promise<T>): Promise<T>;
  learningTransaction<T>(userId: string, action: (store: Store) => Promise<T>): Promise<T>;
  getUserByEmail(email: string): Promise<UserRow | null>;
  getUserById(id: string): Promise<UserRow | null>;
  createUser(data: Pick<UserRow, "email" | "passwordHash" | "name">): Promise<UserRow>;
  updateUser(id: string, patch: Partial<UserRow>): Promise<UserRow>;
  updatePlanCache(userId: string, plan: Pick<UserRow, "plan" | "planStatus" | "planExpiresAt">): Promise<void>;
  putToken(row: TokenRow): Promise<void>;
  takeToken(token: string, type: TokenRow["type"]): Promise<TokenRow | null>;
  upsertStat(stat: QuestionStat): Promise<QuestionStat>;
  upsertStats?(stats: QuestionStat[]): Promise<void>;
  updateReviewStat(userId: string, questionId: string, patch: Partial<Pick<QuestionStat, "mastered" | "favorited" | "wrongCount" | "savedForReview" | "nextReviewAt">>): Promise<QuestionStat | null>;
  claimAttempt(userId: string, attemptId: string, questionId: string): Promise<boolean>;
  claimAttempts?(userId: string, attempts: { attemptId: string; questionId: string }[]): Promise<string[]>;
  getStat(userId: string, questionId: string): Promise<QuestionStat | null>;
  getStats?(userId: string, questionIds: string[]): Promise<QuestionStat[]>;
  listStats(userId: string): Promise<QuestionStat[]>;
  addExam(row: ExamRow): Promise<boolean>;
  listExams(userId: string): Promise<ExamRow[]>;
  countExamsByMode(userId: string): Promise<Record<string, number>>;
  aiCount(userId: string, day: string): Promise<number>;
  bumpAi(userId: string, day: string): Promise<number>;
  consumeAiQuota(
    userId: string,
    day: string,
    limit: number
  ): Promise<{ ok: boolean; used: number; limit: number; remaining: number }>;
  consumeSiteQuota(
    scope: string,
    day: string,
    limit: number
  ): Promise<{ ok: boolean; token: string | null; used: number }>;
  releaseSiteQuota(scope: string, day: string, token: string): Promise<void>;
  seenWebhook(id: string, provider: string): Promise<boolean>;
  listMailUsers(): Promise<UserRow[]>;
  claimEmailSend(userId: string, emailType: EmailType, periodKey: string): Promise<boolean>;
  finalizeEmailSend(
    userId: string,
    emailType: EmailType,
    periodKey: string,
    result: { status: "sent" | "failed"; messageId?: string | null }
  ): Promise<void>;
  getArizonaEntitlement(userId: string): Promise<EntitlementRow | null>;
  listEntitlements(userId: string): Promise<EntitlementRow[]>;
  getStateEntitlement(userId: string, state: string): Promise<EntitlementRow | null>;
  getLatestStateExpiry(userId: string, state: string): Promise<Date | null>;
  listActiveArizonaEntitlements(userId: string): Promise<EntitlementRow[]>;
  getLatestArizonaExpiry(userId: string): Promise<Date | null>;
  getEntitlementByProviderOrder(provider: string, providerOrderId: string): Promise<EntitlementRow | null>;
  insertEntitlement(
    row: Omit<EntitlementRow, "id" | "createdAt" | "updatedAt">
  ): Promise<EntitlementRow>;
  setEntitlementStatus(
    userId: string,
    provider: string,
    providerOrderId: string,
    status: EntitlementStatus
  ): Promise<void>;
  revokeActiveEntitlements(userId: string): Promise<number>;
  deleteTokensForUser(userId: string, type?: TokenRow["type"]): Promise<void>;
  clearLearningData(userId: string): Promise<void>;
  getStudyPlan(userId: string, state: string): Promise<{ userId: string; state: string; document: unknown } | null>;
  saveStudyPlan(row: { userId: string; state: string; document: unknown }): Promise<void>;
  getTombstone(emailHmac: string): Promise<AccountDeletionTombstone | null>;
  upsertTombstone(row: AccountDeletionTombstone): Promise<void>;
};
