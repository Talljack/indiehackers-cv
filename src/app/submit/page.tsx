import type { Metadata } from "next";
import { SubmitClient } from "@/components/SubmitClient";

export const metadata: Metadata = {
  title: "Submit or Nominate a Maker — indiehackers.cv",
  description:
    "Nominate a top indie hacker for the Hall of Fame & Founder Playbooks, or submit your own shipped product to the community directory.",
};

export default function SubmitPage() {
  return <SubmitClient />;
}
