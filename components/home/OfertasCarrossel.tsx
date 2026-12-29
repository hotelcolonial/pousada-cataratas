"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { format } from "@/i18n/format";

// Carrossel da secção "Aproveite nossas ofertas" da home. Os cards chegam como
// children (renderizados no servidor, sem mudanças). O movimento é scroll
// nativo com scroll-snap: no telemóvel desliza-se com o dedo; as setas e os
// pontos só fazem scroll da pista. Sem autoplay.
//
// Quantos cards se veem de cada vez (3 / 2 / 1) decide-o o CSS (.pc-oc em
// home.css); aqui mede-se a pista para saber quantas posições há.
//
// Com 3 ofertas ou menos não há carrossel: sai a grelha de sempre.
const VISIVEIS_DESKTOP = 3;

export default function OfertasCarrossel({
  children,
  textos,
}: {
  children: ReactNode;
  textos: { anterior: string; proximo: string; irPara: string };
}) {
  const cards = Children.toArray(children);
  const total = cards.length;
  const carrossel = total > VISIVEIS_DESKTOP;

  const pista = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState(0);
  const [posicoes, setPosicoes] = useState(Math.max(1, total - VISIVEIS_DESKTOP + 1));

  // Distância entre dois cards seguidos (largura + espaço).
  const passo = () => {
    const c = pista.current?.children;
    if (!c || c.length < 2) return 0;
    return (c[1] as HTMLElement).offsetLeft - (c[0] as HTMLElement).offsetLeft;
  };

  const medir = useCallback(() => {
    const el = pista.current;
    const p = passo();
    if (!el || !p) return;
    const n = Math.round((el.scrollWidth - el.clientWidth) / p) + 1;
    setPosicoes(n);
    setAtual(Math.min(n - 1, Math.max(0, Math.round(el.scrollLeft / p))));
  }, []);

  useEffect(() => {
    const el = pista.current;
    if (!el || !carrossel) return;
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    el.addEventListener("scroll", medir, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", medir);
    };
  }, [carrossel, medir]);

  if (!carrossel) return <div className="pc-ofertas-grid">{cards}</div>;

  const irPara = (i: number) => {
    const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pista.current?.scrollTo({ left: i * passo(), behavior: suave ? "smooth" : "auto" });
  };

  return (
    <div className="pc-oc">
      <div className="pc-oc-janela">
        <button type="button" className="pc-tnav pc-oc-seta pc-oc-ant" aria-label={textos.anterior} disabled={atual === 0} onClick={() => irPara(atual - 1)}>
          <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M9 2 4 7l5 5" stroke="#143C7A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="pc-oc-pista" ref={pista}>
          {cards.map((card, i) => (
            <div className="pc-oc-item" key={i}>{card}</div>
          ))}
        </div>
        <button type="button" className="pc-tnav pc-oc-seta pc-oc-seg" aria-label={textos.proximo} disabled={atual >= posicoes - 1} onClick={() => irPara(atual + 1)}>
          <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M5 2l5 5-5 5" stroke="#143C7A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <div className="pc-oc-pontos">
        {Array.from({ length: posicoes }, (_, i) => (
          <button type="button" key={i} className="pc-oc-ponto" aria-label={format(textos.irPara, { n: i + 1 })} aria-current={i === atual ? "true" : undefined} onClick={() => irPara(i)} />
        ))}
      </div>
    </div>
  );
}
