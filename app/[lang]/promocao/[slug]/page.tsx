import "./promocao.css";
import PromoDetalhe from "@/components/promo/PromoDetalhe";
import { produtoDetails, getProdutos, getProdutoRelated } from "@/lib/data";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import { pageMeta } from "@/i18n/seo";
import { promoEncerrada, promoResumo, promosAtivas } from "@/lib/promos";
import { promoOfferLd } from "@/lib/jsonld";
import JsonLd from "@/components/JsonLd";
import type { Metadata } from "next";

// Regenera de hora a hora: depois do `fim` da promo a página passa a mostrar o
// aviso de encerrada e ganha noindex sem novo deploy.
export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const { lang, slug } = await params;
  const loc = isLocale(lang) ? lang : "pt";
  const dict = await getDictionary(lang);
  const produtos = getProdutos(loc);
  const p = produtos[slug] ?? produtos["longa-estadia"];
  const meta = pageMeta({ lang: loc, path: `/promocao/${slug}`, title: p.seoTitle ?? p.name + dict.meta.titleSuffix, description: p.seoDesc ?? p.desc, image: p.ogImage ?? p.foto });
  // Promo encerrada: fica no ar (com o aviso) mas sai do índice.
  return promoEncerrada(slug) ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export function generateStaticParams() {
  return locales.flatMap((lang) =>
    Object.keys(produtoDetails).map((slug) => ({ lang, slug })),
  );
}

export default async function Produto({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  const loc = isLocale(lang) ? lang : "pt";
  const dict = await getDictionary(lang);
  const produtos = getProdutos(loc);
  const p = produtos[slug] ?? produtos["longa-estadia"];
  // Offer só enquanto a promo estiver anunciada (ativa e dentro da vigência).
  const ativa = promosAtivas().find((a) => a.slug === slug);

  return (
    <>
    {ativa && (
      <JsonLd data={{ "@context": "https://schema.org", ...promoOfferLd({ lang: loc, slug, name: p.name, description: promoResumo(p, { semPreco: true }), fim: ativa.fim }) }} />
    )}
    <PromoDetalhe
      p={p}
      produtoRelated={getProdutoRelated(loc)}
      dict={dict}
      lang={lang}
      loc={loc}
      slug={slug}
      encerrada={promoEncerrada(slug)}
    />
    </>
  );
}
