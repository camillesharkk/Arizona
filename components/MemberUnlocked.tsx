export function MemberUnlocked({ compact = false }: { compact?: boolean }) {
  return <span className={compact ? "study-unlocked" : "feature-unlocked"} aria-hidden={compact || undefined}>
    <img src="/images/topic-practice/tabler/unlock.svg" alt="" width={16} height={16} />
    {!compact && "Unlocked with your membership"}
  </span>;
}
