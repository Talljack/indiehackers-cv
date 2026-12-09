import { getAllMakers } from "@/lib/profiles";
import { HomeClient } from "@/components/HomeClient";

export const revalidate = 60;

export default async function HomePage() {
  const makers = await getAllMakers();
  return <HomeClient makers={makers} />;
}
