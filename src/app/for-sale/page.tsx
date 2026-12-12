import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, ShieldCheck, Tag } from "lucide-react";
import { getAllMakers } from "@/lib/profiles";
import { ProductIcon } from "@/components/ProductIcon";
import { DealAlertCard } from "@/components/DealAlertCard";
import { formatMrr, slugifyUsername } from "@/lib/utils";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Micro-SaaS For Sale · Verified Indie Acquisition Marketplace",
  description:
    "Browse verified Micro-SaaS products listed directly by indie hackers. API-checked financials, mutual NDA data rooms, and 0% broker commission.",
};

export default async function ForSaleMarketplacePage() {
  const makers = await getAllMakers();

  const listings = makers
    .flatMap((maker) =>
      maker.products
        .filter((p) => p.forSale)
        .map((product) => ({
          maker,
          product,
          slug: product.slug || slugifyUsername(product.name),
        }))
    )
    .sort((a, b) => Number(Boolean(b.product.featuredSale)) - Number(Boolean(a.product.featuredSale)));

  // If no community listings yet, showcase 3 curated example data rooms so visitors immediately see the format
  const demoSamples =
    listings.length === 0
      ? makers
          .filter((m) => m.products.some((p) => p.status === "active" && p.mrr > 0))
          .slice(0, 3)
          .map((maker) => {
            const product =
              maker.products.find((p) => p.status === "active" && p.mrr > 0) ||
              maker.products[0];
            return {
              maker,
              product,
              slug: product.slug || slugifyUsername(product.name),
              isSample: true,
            };
          })
      : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
            <Tag className="h-3.5 w-3.5" />
            <span>Micro-SaaS Deal Room · 0% Commission</span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
            待售 Micro-SaaS 尽调广场 · Micro-SaaS For Sale
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
            独立开发者直连挂牌，支持 API 实时财务验真、6 个月脱敏收入柱状图与防白嫖 NDA 买家过滤。
          </p>
        </div>

        <Link
          href="/dashboard"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-4 text-xs font-bold text-zinc-950 shadow-[0_0_20px_rgba(245,158,11,0.25)] hover:bg-amber-300"
        >
          <span>挂牌我的项目 / List Project</span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      <DealAlertCard />

      {listings.length > 0 ? (
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {listings.map(({ maker, product, slug }) => (
            <Link
              key={`${maker.username}-${product.id}`}
              href={`/${maker.username}/${slug}/sale`}
              className="group flex flex-col justify-between rounded-3xl border border-amber-500/30 bg-white p-5 transition-all hover:border-amber-400 dark:bg-[#0B0B0F]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ProductIcon
                      icon={product.icon}
                      name={product.name}
                      url={product.url}
                      size="md"
                      className="bg-amber-500/15"
                    />
                    <div>
                      <h2 className="flex items-center gap-1.5 font-bold text-zinc-950 group-hover:text-amber-500 dark:text-white dark:group-hover:text-amber-300">
                        <span>{product.name}</span>
                        {product.featuredSale && (
                          <span className="rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-zinc-950">
                            FEATURED
                          </span>
                        )}
                      </h2>
                      <div className="font-mono text-[11px] text-zinc-500">
                        by @{maker.username}
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-600 dark:text-amber-300">
                    {product.askingPrice || "Open"}
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {product.tagline.zh || product.tagline.en}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3.5 font-mono text-xs dark:border-white/[0.08]">
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {formatMrr(product.mrr)}/mo MRR
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 group-hover:text-amber-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span>打开尽调室 →</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-8">
          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
            当前暂无正式挂牌的社区项目——以下是 3 个
            <strong className="mx-1 font-bold">尽调室格式演示</strong>
            ，你可以随时去「工作台 → 产品」勾选「挂牌待售」成为第 1 个上架项目！
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {demoSamples.map(({ maker, product, slug }) => (
              <Link
                key={`${maker.username}-${product.id}`}
                href={`/${maker.username}/${slug}/sale`}
                className="group flex flex-col justify-between rounded-3xl border border-zinc-200 bg-white p-5 transition-all hover:border-amber-400/60 dark:border-white/[0.08] dark:bg-[#0B0B0F]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase text-amber-500">
                      DATA ROOM PREVIEW
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-500">
                      {formatMrr(product.mrr)}/mo
                    </span>
                  </div>
                  <h2 className="mt-2 flex items-center gap-2 text-lg font-bold text-zinc-950 group-hover:text-amber-500 dark:text-white dark:group-hover:text-amber-300">
                    <ProductIcon icon={product.icon} name={product.name} url={product.url} size="sm" />
                    <span>{product.name}</span>
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-xs text-zinc-600 dark:text-zinc-400">
                    {product.tagline.zh || product.tagline.en}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 font-mono text-[11px] text-zinc-500 dark:border-white/[0.08]">
                  <span>@{maker.username}</span>
                  <span className="text-amber-500">查看尽调页样例 →</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
