import type { Metadata } from "next";
import { PricingClient } from "@/components/PricingClient";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Simple, indie-friendly pricing. Free forever for your core Proof-of-Work Bento CV, or upgrade to Pro for custom domains, analytics, and lifetime founder perks.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return <PricingClient />;
}
