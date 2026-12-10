import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMakerByUsername } from "@/lib/profiles";
import { SaleDataRoomClient } from "@/components/SaleDataRoomClient";
import { formatMrr, slugifyUsername } from "@/lib/utils";

export const revalidate = 60;

function compactSlug(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]/g, "");
}

async function resolveListing(username: string, productParam: string) {
  const maker = await getMakerByUsername(username);
  if (!maker) return null;
  const decoded = decodeURIComponent(productParam);
  const target = slugifyUsername(decoded);
  const compactTarget = compactSlug(decoded);
  const product = maker.products.find(
    (p) =>
      slugifyUsername(p.slug || p.name) === target ||
      compactSlug(p.slug || p.name) === compactTarget ||
      p.id.toLowerCase() === decoded.toLowerCase()
  );
  if (!product) return null;
  return { maker, product };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string; product: string }>;
}): Promise<Metadata> {
  const { username, product: productParam } = await params;
  const resolved = await resolveListing(username, productParam);
  if (!resolved) {
    return { title: "Listing Not Found" };
  }
  const { maker, product } = resolved;
  const slug = product.slug || slugifyUsername(product.name);
  const title = `${product.name} For Sale (${formatMrr(product.mrr)}/mo MRR)`;
  const description = `Verified Micro-SaaS acquisition data room for ${product.name} by ${maker.name}. Direct founder deal with 0% commission.`;
  const ogUrl = `/api/og/sale?product=${encodeURIComponent(product.name)}&username=${encodeURIComponent(maker.username)}&slug=${encodeURIComponent(slug)}&asking=${encodeURIComponent(product.askingPrice || "Open")}&mrr=${product.mrr}&verified=${Boolean(product.saleVerified) || maker.revenueSource !== "public_reported"}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: ogUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogUrl],
    },
  };
}

export default async function SaleDataRoomPage({
  params,
}: {
  params: Promise<{ username: string; product: string }>;
}) {
  const { username, product } = await params;
  const resolved = await resolveListing(username, product);
  if (!resolved) {
    notFound();
  }
  return (
    <SaleDataRoomClient maker={resolved.maker} product={resolved.product} />
  );
}
