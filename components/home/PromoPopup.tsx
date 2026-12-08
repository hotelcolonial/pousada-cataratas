"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { bookingUrl } from "@/lib/booking";
import { localePath } from "@/i18n/config";
import { PROMO_POPUP, PROMO_POPUP_TEMPORADA, vigente } from "@/lib/promos";

// Pop-up promocional de la Home. Imagen localizada (pt/es/en), con título/alt
// SEO semántico. Al hacer click lleva al motor de reservas con el cupón
// CATARATAS10 ya aplicado (es el defaultCoupon de lib/booking.ts). Se muestra SIEMPRE
// que se carga la Home (primera visita y cada refresh).
//
// El interruptor y la ruta de la imagen viven en lib/promos.ts (PROMO_POPUP),
// junto al resto de la configuración de promociones: la arte lleva el mes y el
// parque impresos, así que caduca con la promoción.
//
// Mientras haya un pop-up de temporada vigente (PROMO_POPUP_TEMPORADA, hoy
// Réveillon 2027 hasta el 31/12/2026) se muestra ese en su lugar: arte con fondo
// transparente, igual en los tres idiomas, y el clic lleva a la página de la promo.

const BASE = PROMO_POPUP.base;

type Promo = { src: string; alt: string; close: string };

const PROMO: Record<string, Promo> = {
  pt: {
    src: `${BASE}-pt.webp`,
    alt: "Reserve direto e ganhe 10% OFF na Pousada Cataratas em Foz do Iguaçu com o cupom CATARATAS10",
    close: "Fechar",
  },
  es: {
    src: `${BASE}-es.webp`,
    alt: "Reserva directo y gana 10% OFF en Pousada Cataratas en Foz de Iguazú con el cupón CATARATAS10",
    close: "Cerrar",
  },
  en: {
    src: `${BASE}-en.webp`,
    alt: "Book direct and get 10% OFF at Pousada Cataratas in Foz do Iguaçu with coupon CATARATAS10",
    close: "Close",
  },
};

export default function PromoPopup() {
  const lang = useLocale();
  const promo = PROMO[lang] ?? PROMO.pt;
  const [open, setOpen] = useState(false);
  // Pop-up de temporada (lib/promos.ts) dentro da vigência? Decide-se no
  // navegador, junto com a abertura, para não haver diferença de hidratação.
  const [temporada, setTemporada] = useState(false);

  // Al entrar/refrescar la Home: mostrar tras un breve retraso, siempre.
  // Con PROMO_POPUP.ativo en false no se programa nada y el pop-up no aparece.
  useEffect(() => {
    const t2 = PROMO_POPUP_TEMPORADA.ativo && vigente(PROMO_POPUP_TEMPORADA);
    if (!PROMO_POPUP.ativo && !t2) return;
    setTemporada(t2);
    const t = setTimeout(() => setOpen(true), 700);
    return () => clearTimeout(t);
  }, []);

  const close = () => setOpen(false);

  // Cerrar con Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  const T = PROMO_POPUP_TEMPORADA;
  const alt = temporada ? (T.alt[lang] ?? T.alt.pt) : promo.alt;

  return (
    <div
      onClick={close}
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        background: "rgba(20,33,51,.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ position: "relative", width: temporada ? "min(600px, 92vw, 88vh)" : "min(640px, 92vw, 97vh)" }}
      >
        <button
          type="button"
          aria-label={promo.close}
          onClick={close}
          style={{
            position: "absolute",
            // Na arte de temporada (fundo transparente) o botão fica no canto do
            // cartão desenhado, não no canto da imagem.
            top: temporada ? "calc(16% - 18px)" : "-14px",
            right: temporada ? "calc(12.5% - 18px)" : "-14px",
            width: "36px",
            height: "36px",
            borderRadius: "50%",
            border: "none",
            background: "#143C7A",
            color: "#FFFFFF",
            fontSize: "20px",
            lineHeight: 1,
            cursor: "pointer",
            boxShadow: "0 6px 18px rgba(20,39,51,.35)",
            zIndex: 1,
          }}
        >
          ×
        </button>
        <a
          href={temporada ? localePath(lang, "/promocao/" + T.slug) : bookingUrl(lang)}
          target={temporada ? undefined : "_blank"}
          rel={temporada ? undefined : "noopener noreferrer"}
          onClick={close}
          style={{ display: "block" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={temporada ? T.src : promo.src}
            alt={alt}
            title={alt}
            width={temporada ? T.width : 1080}
            height={temporada ? T.height : 911}
            style={{
              display: "block",
              width: "100%",
              height: "auto",
              cursor: "pointer",
              filter: "drop-shadow(0 24px 60px rgba(20,39,51,.4))",
            }}
          />
        </a>
      </div>
    </div>
  );
}
