import { PracticeLaunch } from "@/components/PracticeLaunch";
import { topicPracticeSummary } from "@/lib/practice-draw";
import type { StateCode } from "@/lib/types";

export function StatePracticeLaunch({ stateCode = "AZ" }: { stateCode?: StateCode }) {
  return <PracticeLaunch stateCode={stateCode} topicSummary={topicPracticeSummary(stateCode)} />;
}
