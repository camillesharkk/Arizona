import { AccessLoading } from "@/components/AccessLoading";

export default function Loading() {
  return <main className="wrap hero"><h1>Dashboard</h1><AccessLoading detail="Checking your account before loading your progress." /></main>;
}
