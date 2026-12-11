import { getActiveSponsorSlots, getAllMakers } from "@/lib/profiles";
import { HomeClient } from "@/components/HomeClient";

export const revalidate = 60;

export default async function HomePage() {
  const [makers, sponsorSlots] = await Promise.all([
    getAllMakers(),
    getActiveSponsorSlots(),
  ]);
  return <HomeClient makers={makers} sponsorSlots={sponsorSlots} />;
}
