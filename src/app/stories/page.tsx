import type { Metadata } from "next";
import { getAllStories } from "@/data/curated-makers";
import { StoriesIndexClient } from "@/components/StoriesIndexClient";

export const metadata: Metadata = {
  title: "Founder Stories & Playbooks",
  description:
    "Structured breakdowns of how top solo indie hackers made their first dollar, acquired users, and built profitable products.",
};

export default function StoriesPage() {
  const entries = getAllStories();
  return <StoriesIndexClient entries={entries} />;
}
