import type { Metadata } from "next";
import { SubmitClient } from "@/components/SubmitClient";

export const metadata: Metadata = {
  title: "Nominate a Profitable Maker Story",
  description:
    "Nominate an indie hacker with verified revenue or real Build-in-Public growth lessons for indiehackers.cv Founder Playbooks.",
  alternates: { canonical: "/submit" },
};

export default function SubmitPage() {
  return <SubmitClient />;
}
