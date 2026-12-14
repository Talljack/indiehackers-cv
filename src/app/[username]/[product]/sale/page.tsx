import { redirect } from "next/navigation";

export default async function ProductSaleRedirectPage({
  params,
}: {
  params: Promise<{ username: string; product: string }>;
}) {
  const { username } = await params;
  redirect(`/${encodeURIComponent(username)}`);
}
