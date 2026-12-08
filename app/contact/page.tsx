import { publicBrand } from "@/lib/brand";
import { ContactForm } from "@/components/ContactForm";
import { pageMeta } from "@/lib/seo";
import { paths } from "@/lib/paths";

const meta = pageMeta({
  title: "Contact",
  description: "Send a message about practice tests, your account, or the study platform.",
  path: paths.contact,
});

export const metadata = { ...meta, robots: { index: false, follow: true } };

export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string; review?: string }> }) {
  const params = await searchParams;
  const examRefund = params.topic === "lifetime-exam-refund";
  const reviewId = typeof params.review === "string" && /^[a-z0-9][a-z0-9-]{0,79}$/.test(params.review) ? params.review : undefined;
  return (
    <main className="wrap hero">
      <p className="kicker">Support</p>
      <h1>Contact {publicBrand}</h1>
      {examRefund && (
        <section className="card">
          <h2>Lifetime Pro exam guarantee request</h2>
          <p>An approved request refunds the $10 exam guarantee fee. Your lifetime Pro access remains active.</p>
          <p>Apply within 30 days of official results for an exam taken after purchase. Include your order number, exam date and result date. Ask for submission instructions for your official failure proof if it contains personal information.</p>
          <p>Complete requests are reviewed within 5–7 business days. Paddle and your bank determine settlement timing.</p>
        </section>
      )}
      <ContactForm examRefund={examRefund} reviewId={reviewId} />
    </main>
  );
}
