import { publicBrand } from "@/lib/brand";
import { redirect } from "next/navigation";
import { DeleteAccountClient } from "@/components/DeleteAccountClient";
import { pageMeta } from "@/lib/seo";
import { paths } from "@/lib/paths";
import { getArizonaEntitlement } from "@/lib/entitlements";
import { getSession } from "@/lib/session";
import { getStore } from "@/lib/store";

export const metadata = pageMeta({
  title: "Delete account",
  description: `Permanently delete your ${publicBrand} account.`,
  path: paths.accountDelete,
  index: false,
});

export default async function DeleteAccountPage() {
  const session = await getSession();
  if (!session) redirect(paths.login);
  const store = await getStore();
  const user = await store.getUserById(session.id);
  if (!user || user.deletedAt) redirect(paths.login);
  const entitlement = await getArizonaEntitlement(session.id);
  return (
    <main className="wrap hero">
      <h1>Delete account</h1>
      <DeleteAccountClient
        email={user.email}
        arizonaPro={Boolean(entitlement)}
        planExpiresAt={entitlement?.expiresAt ?? null}
      />
    </main>
  );
}
