import { getActiveSponsorSlots, getAllMakers } from "@/lib/profiles";
import { getDailyRadarFeed } from "@/lib/radar";
import { HomeClient } from "@/components/HomeClient";

export const revalidate = 60;

export default async function HomePage() {
  const [makers, radarFeed, sponsorSlots] = await Promise.all([
    getAllMakers(),
    getDailyRadarFeed(),
    getActiveSponsorSlots(),
  ]);
  return (
    <HomeClient
      makers={makers}
      radarFeed={radarFeed}
      sponsorSlots={sponsorSlots}
    />
  );
}
