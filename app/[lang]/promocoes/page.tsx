import "./promocoes.css";
import ContatoStrip from "@/components/ContatoStrip";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import { pageMeta } from "@/i18n/seo";
import JsonLd from "@/components/JsonLd";
import { breadcrumbLd, makesOfferLd, promoOfferLd } from "@/lib/jsonld";
import { bookingUrl } from "@/lib/booking";
import { dataFim, promosLimitadas, promosPermanentes, promoResumo, promoTexto } from "@/lib/promos";
import { WHATSAPP_HREF } from "@/lib/whatsapp";
import { format } from "@/i18n/format";
import { getProdutos } from "@/lib/data";
import PromoLimitada from "@/components/promo/PromoLimitada";
import PromoCard from "@/components/promo/PromoCard";
import type { Metadata } from "next";

// As promoções com prazo (`fim` em lib/promos.ts) saem sozinhas: a página
// regenera-se de hora a hora para refletir a vigência.
export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const loc = isLocale(lang) ? lang : "pt";
  const dict = await getDictionary(lang);
  return pageMeta({ lang: loc, path: "/promocoes", title: dict.meta.titlePromocoes, description: dict.meta.descPromocoes, image: "/images/real/home/area-piscina-pousada-cataratas-foz-do-iguacu.webp" });
}

// Reemplazo del <image-slot fit="cover"> del export.
function SlotImg({ src, alt = "" }: { src: string; alt?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
    />
  );
}

export default async function Promocoes({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const loc = isLocale(lang) ? lang : "pt";
  const produtos = getProdutos(loc);
  const dict = await getDictionary(lang);
  const t = dict.promocoesList;
  const limitadas = promosLimitadas();
  const permanentes = promosPermanentes();
  const ofertas = [...limitadas, ...permanentes].map((p) =>
    promoOfferLd({ lang: loc, slug: p.slug, name: produtos[p.slug].name, description: promoResumo(produtos[p.slug], { semPreco: true }), fim: p.fim }),
  );
  return (
    <>
      {ofertas.length > 0 && <JsonLd data={makesOfferLd(loc, ofertas)} />}
      <JsonLd data={breadcrumbLd(loc, [{ name: dict.nav.inicio, path: "/" }, { name: dict.nav.promocoes, path: "/promocoes" }])} />
      {/* HEADER BANNER */}
      <section
        style={{ position: "relative", width: "100%", height: "40vh", minHeight: "300px", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", background: "#143C7A" }}
      >
        <SlotImg src="/images/real/home/area-piscina-pousada-cataratas-foz-do-iguacu.webp" alt={dict.alts.promocoesBanner} />
        <div style={{ position: "absolute", inset: 0, background: "rgba(20,60,122,.46)" }} />
        <h1 style={{ position: "relative", fontFamily: "var(--font-gilda), Georgia, serif", fontWeight: 500, fontSize: "clamp(32px, 8vw, 66px)", lineHeight: 1, color: "#FFFFFF", textAlign: "center", margin: 0, padding: "0 22px" }}>
          {dict.promocoesList.bannerTitle}
        </h1>
      </section>

      <div id="ofertas" className="pr-ofertas">
        {/* A. PROMOS COM PRAZO: só aparece se houver alguma vigente */}
        {limitadas.length > 0 && (
          <section className="pr-bloco">
            <h2 className="pr-h2">{t.limitadoTitle}</h2>
            <div className="pr-lims">
              {limitadas.map((p) => (
                <PromoLimitada
                  key={p.slug}
                  promo={p}
                  texto={promoTexto(dict, p)}
                  destaque={produtos[p.slug]?.destaque}
                  booking={produtos[p.slug]?.booking}
                  validade={format(t.validoAte, { data: dataFim(p.fim, loc) })}
                  textos={{ reservar: dict.promocaoProduct.reservarAgora, detalhes: t.verDetalhes }}
                  lang={lang}
                />
              ))}
            </div>
          </section>
        )}

        {/* B. PROMOS PERMANENTES: todas com foto e botão azul */}
        {permanentes.length > 0 && (
          <section className="pr-bloco">
            <h2 className="pr-h2">{t.pousadaTitle}</h2>
            <div className="pr-cards">
              {permanentes.map((p) => (
                <PromoCard
                  key={p.slug}
                  promo={{ ...p, cor: "dark" }}
                  texto={promoTexto(dict, p)}
                  destaque={produtos[p.slug]?.destaque}
                  cta={t.cardCta}
                  lang={lang}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* FAIXA: reservar direto */}
      <section className="pr-faixa">
        <div className="pr-faixa-in">
          <div>
            <div className="pr-faixa-eyebrow">{t.eyebrow}</div>
            <h2 className="pr-faixa-h">{t.title}</h2>
            <p className="pr-faixa-p">{t.p1}</p>
          </div>
          <div className="pr-faixa-resv">
            <h3 className="pr-faixa-h3">{t.reservasTitle}</h3>
            <div className="pr-botoes">
              <a href={bookingUrl(lang)} target="_blank" rel="noopener noreferrer" className="pr-btn pr-btn-ouro">{dict.promocaoProduct.reservarAgora}</a>
              <a href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" className="pr-btn pr-btn-claro">{t.bannerCta}</a>
            </div>
          </div>
        </div>
      </section>

      {/* ============ LOCALIZAÇÃO ============ */}
      <ContatoStrip dict={dict} style={{ margin: 0, padding: 0 }} />
    </>
  );
}
