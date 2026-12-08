import { MemberUnlocked } from "@/components/MemberUnlocked";
import { DailyStudyClient } from "@/components/DailyStudyClient";
import { DailyStudySample } from "@/components/DailyStudySample";
import { dailyStudyAccount } from "@/lib/daily-study-access";
import { dailyStudySample } from "@/lib/daily-study-sample";
import type { StateCode } from "@/lib/types";

export async function DailyStudyPageContent({ stateCode, title = "Daily Study" }: { stateCode: StateCode; title?: string }) {
  const { session, allowed } = await dailyStudyAccount(stateCode);
  return (
    <main className="wrap hero">
      <div className="feature-title"><h1>{title}</h1>{allowed && <MemberUnlocked />}</div>
      {allowed
        ? <DailyStudyClient key={stateCode} stateCode={stateCode} />
        : <DailyStudySample key={stateCode} stateCode={stateCode} signedOut={!session} {...dailyStudySample(stateCode)} />}
    </main>
  );
}
