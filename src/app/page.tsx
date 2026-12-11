import { getActiveSponsorSlots, getAllMakers } from "@/lib/profiles";
import { getMergedStories } from "@/lib/stories";
import { HomeClient } from "@/components/HomeClient";

export const revalidate = 60;

export default async function HomePage() {
  const [makers, stories, sponsorSlots] = await Promise.all([
    getAllMakers(),
    getMergedStories(),
    getActiveSponsorSlots(),
  ]);
  return (
    <HomeClient
      makers={makers}
      stories={stories}
      sponsorSlots={sponsorSlots}
    />
  );
}
