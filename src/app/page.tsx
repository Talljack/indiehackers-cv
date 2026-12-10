import { getAllMakers } from "@/lib/profiles";
import { getDailyRadarFeed } from "@/lib/radar";
import { HomeClient } from "@/components/HomeClient";

export const revalidate = 60;

export default async function HomePage() {
  const [makers, radarFeed] = await Promise.all([
    getAllMakers(),
    getDailyRadarFeed(),
  ]);
  return <HomeClient makers={makers} radarFeed={radarFeed} />;
}
