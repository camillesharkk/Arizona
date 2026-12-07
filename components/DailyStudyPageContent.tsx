import { Suspense } from "react";
import { AccessLoading } from "@/components/AccessLoading";
import { DailyStudyClient } from "@/components/DailyStudyClient";
import { DailyStudySample } from "@/components/DailyStudySample";
import { dailyStudyAccount } from "@/lib/daily-study-access";
import { dailyStudySample } from "@/lib/daily-study-sample";
import type { StateCode } from "@/lib/types";

export function DailyStudyPageContent({ stateCode, title = "Daily Study" }: { stateCode: StateCode; title?: string }) {
  return <main className="wrap hero">
    <h1>{title}</h1>
    <Suspense fallback={<AccessLoading detail="Checking access to your daily plan and scheduled reviews." />}>
      <DailyStudyContent stateCode={stateCode} />
    </Suspense>
  </main>;
}

async function DailyStudyContent({ stateCode }: { stateCode: StateCode }) {
  const { session, allowed } = await dailyStudyAccount(stateCode);
  return allowed
    ? <DailyStudyClient key={stateCode} stateCode={stateCode} />
    : <DailyStudySample key={stateCode} stateCode={stateCode} signedOut={!session} {...dailyStudySample(stateCode)} />;
}
