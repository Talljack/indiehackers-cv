import type { Metadata } from "next";
import { getAllMakers } from "@/lib/profiles";
import { getMergedStories } from "@/lib/stories";
import { HomeClient } from "@/components/HomeClient";

export const revalidate = 60;

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
    languages: {
      en: "/",
      "zh-CN": "/?lang=zh",
      "x-default": "/",
    },
  },
};

export default async function HomePage() {
  const [makers, stories] = await Promise.all([
    getAllMakers(),
    getMergedStories(),
  ]);
  return <HomeClient makers={makers} stories={stories} />;
}
