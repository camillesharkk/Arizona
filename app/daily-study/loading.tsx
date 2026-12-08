import { AccessLoading } from "@/components/AccessLoading";

export default function Loading() {
  return (
    <main className="wrap hero" aria-busy="true">
      <h1>Daily Study</h1>
      <AccessLoading centered detail="Loading the daily plan after checking your access." />
    </main>
  );
}
