import { publicBrand } from "@/lib/brand";
import { AuthForm } from "@/components/AuthForm";
import { pageMeta } from "@/lib/seo";
import { paths } from "@/lib/paths";

export const metadata = pageMeta({ title: "Forgot password", description: `Reset your ${publicBrand} password.`, path: paths.forgot, index: false });

export default function ForgotPage() {
  return (
    <main className="wrap hero">
      <h1>Forgot password</h1>
      <AuthForm mode="forgot" />
    </main>
  );
}
