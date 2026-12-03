import { MemberCopy } from "@/components/MemberCopy";
import { AuthForm } from "@/components/AuthForm";
import { pageMeta } from "@/lib/seo";
import { paths } from "@/lib/paths";

export const metadata = pageMeta({
  title: "Create a free Notary Exam Prep account",
  description: "Register to sync practice tests, mistakes, and study progress in the cloud.",
  path: paths.register,
  index: false,
});

export default function RegisterPage() {
  return (
    <main className="wrap hero">
      <h1><MemberCopy member="Create a study account">Create a free account</MemberCopy></h1>
      <p className="lede">Optional until you want scores and the notebook saved across devices.</p>
      <AuthForm mode="register" />
    </main>
  );
}
