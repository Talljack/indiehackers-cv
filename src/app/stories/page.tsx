import type { Metadata } from "next";
import { getMergedStories } from "@/lib/stories";
import { StoriesIndexClient } from "@/components/StoriesIndexClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Founder Stories & Profitable Indie Playbooks",
  description:
    "Structured case studies of real solo founders and profitable micro-SaaS products: first dollar tactics, growth channels, tech stacks, and revenue breakdowns.",
  alternates: {
    canonical: "/stories",
    languages: {
      en: "/stories",
      "zh-CN": "/stories?lang=zh",
      "x-default": "/stories",
    },
  },
};

export default async function StoriesPage() {
  const entries = await getMergedStories();
  return <StoriesIndexClient entries={entries} />;
}
