import type { Dictionary } from "@/i18n/getDictionary";
import type { ProdutoDetail } from "@/lib/data";

// ========================= AS PROMOÇÕES DO SITE =========================
// Este ficheiro é a ÚNICA lista de promoções. Lê-a quem precisar delas:
//   • a secção "Ofertas especiais" no topo da home (carrossel, todas as ativas)
//   • a lista "Confira as Promoções" mais abaixo na home (todas as ativas)
//   • /promocoes: cards grandes para as que têm `fim`, grelha para as demais
// Aqui ficam só o slug, as imagens e os interruptores; os TEXTOS de cada promo
// (sobretítulo, nome, gancho e alt das imagens) vivem em `promos` nos três
// dicionários — i18n/dictionaries/pt|es|en.json, indexados pela mesma `key`.
//
// 👉 DESLIGAR UMA PROMO: `ativa: false` — sai dos três sítios de uma vez. A
//    página de detalhe /promocao/<slug> continua a existir, só deixa de ser
//    anunciada.
// 👉 PROMO COM PRAZO: `fim: "AAAA-MM-DD"` (último dia da vigência, inclusive,
//    hora de Brasília). No dia seguinte sai sozinha da home e de /promocoes —
//    as duas páginas regeneram-se de hora a hora (`revalidate`).
// 👉 MUDAR A ORDEM DO CARROSSEL DA HOME: `PRIMEIRO_NO_CARROSSEL`, mais abaixo.
// 👉 PROMO NOVA: acrescentar uma entrada aqui + o bloco de textos com a mesma
//    `key` nos três dicionários. Os textos da página de detalhe vivem em
//    `produtoDetails` (lib/data.ts + lib/translations).

/** Chaves do bloco `promos` do dicionário — o TypeScript garante que batem certo. */
export type PromoKey = keyof Dictionary["promos"];

export type Promo = {
  /** Onde estão os textos: dict.promos[key] */
  key: PromoKey;
  /** Slug da página de detalhe: /promocao/<slug> */
  slug: string;
  /** Miniatura do item da lista da home (formato paisagem, ~104x76). */
  imgHome: string;
  /** Imagem do card (recortada em 3/4). */
  imgCard: string;
  /** Arte 3/4 (1200x1600) só para "Por tempo limitado" em /promocoes, onde se vê
   *  a 240x320: pouco texto e grande. Sem ela, usa-se a `imgCard`. */
  imgOferta?: string;
  /** Cor do botão: dourado destaca, azul é o padrão. */
  cor: "accent" | "dark";
  /** Anunciada na home e na grelha? */
  ativa: boolean;
  /** Último dia da vigência (AAAA-MM-DD, inclusive). Sem isto, não caduca. */
  fim?: string;
};

/** Ainda dentro da vigência? Conta até ao fim do dia `fim` em Brasília (UTC-3). */
export function vigente(p: { fim?: string }, agora: Date = new Date()): boolean {
  if (!p.fim) return true;
  return agora.getTime() < new Date(`${p.fim}T23:59:59.999-03:00`).getTime();
}

// ---------------------------- SLOT SAZONAL ----------------------------
// Um lugar da lista roda a cada temporada: foi "Agosto Encantador", depois
// "Setembro Encantador", "Outubro Kids", "Réveillon 2027", agora é "Verão em
// Família".
//
// 👉 QUANDO A VIGÊNCIA ACABAR não é preciso fazer nada: depois de `fim` o lugar
//    passa sozinho a mostrar a promo perene (Reserva antecipada). Para tirá-la
//    antes do prazo: `ativa: false`.
// 👉 TROCAR POR UMA PROMO NOVA: mudar o `slug`, as imagens e o `fim` em
//    `atual`, e os textos em `promos.sazonal` nos três dicionários. Passar a
//    promo que sai para `anteriores` (slug + fim), para a página dela continuar
//    a mostrar o aviso de encerrada e o noindex.
export const PROMO_SAZONAL = {
  /** Interruptor único da promo de temporada. */
  ativa: true,

  /** O que se mostra enquanto `ativa` for true e a vigência não tiver acabado. */
  atual: {
    key: "sazonal",
    slug: "verao-em-familia",
    // Válida para hospedagens em janeiro. No dia 01/02 sai sozinha do site.
    fim: "2027-01-31",
    // O card leva a arte vertical 3/4 da promo (entra inteira). A miniatura da
    // lista da home é paisagem: foto da piscina.
    imgHome: "/images/real/home/piscina-vista-espreguicadeiras-guarda-sois-pousada-cataratas-foz-do-iguacu.webp",
    imgCard: "/images/promos/verao-em-familia-capa-pousada-cataratas-foz-do-iguacu.webp",
    imgOferta: "/images/promos/verao-em-familia-oferta-pousada-cataratas-foz-do-iguacu.webp",
    cor: "accent",
  },

  /** Promos de temporada que já ocuparam o lugar, com a data em que acabaram. */
  anteriores: [
    { slug: "outubro-kids", fim: "2026-10-31" },
  ],

  /** O que ocupa o lugar quando `ativa` for false ou a vigência acabar. */
  perene: {
    key: "perene",
    slug: "antecipada",
    imgHome: "/images/real/home/fachada-vista-rua-pousada-cataratas-foz-do-iguacu.webp",
    imgCard: "/images/real/home/fachada-palmeiras-pousada-cataratas-foz-do-iguacu.webp",
    cor: "dark",
  },
} as const;

/** O slot sazonal resolvido no momento do pedido (interruptor + vigência). */
const slotSazonal = () =>
  PROMO_SAZONAL.ativa && vigente(PROMO_SAZONAL.atual) ? PROMO_SAZONAL.atual : PROMO_SAZONAL.perene;

// ------------------------------ A LISTA ------------------------------
// A ordem daqui é a ordem em que aparecem na home e na grelha.
const promos = (): Promo[] => [
  {
    key: "morador",
    slug: "morador",
    imgHome: "/images/real/home/entrada-pousada-cataratas-foz-do-iguacu.webp",
    imgCard: "/images/real/home/piscina-guarda-sol-pousada-cataratas-foz-do-iguacu.webp",
    cor: "dark",
    ativa: true,
  },
  {
    ...slotSazonal(),
    ativa: true,
  },
  // Ainda vigente enquanto a promo de verão já ocupa o slot sazonal: fica nas
  // listas, no carrossel da home e no pop-up, e sai sozinha depois de `fim`.
  // Manter a entrada: é dela que a página tira o aviso de encerrada e o noindex.
  {
    key: "reveillon",
    slug: "reveillon-2027",
    fim: "2026-12-31",
    imgHome: "/images/real/home/piscina-espreguicadeiras-arvores-pousada-cataratas-foz-do-iguacu.webp",
    imgCard: "/images/promos/reveillon-2027-capa-pousada-cataratas-foz-do-iguacu.webp",
    cor: "accent",
    ativa: true,
  },
  {
    key: "day-use",
    slug: "day-use",
    imgHome: "/images/real/home/cafe-da-manha-pousada-cataratas-foz-do-iguacu.webp",
    imgCard: "/images/real/home/piscina-lazer-pousada-cataratas-foz-do-iguacu.webp",
    cor: "dark",
    ativa: true,
  },
  {
    key: "longa-estadia",
    slug: "longa-estadia",
    // O buffet do Aipim Gastronomia nos dois lugares: o almoço no restaurante é
    // o que a promoção tem de mais apetecível. As fotos da pousada ficam na
    // página de detalhe (`banner` e `galeria` em lib/data.ts).
    imgHome: "/images/real/promocoes/restaurante-aipim-gastronomia-buffet-almoco-pousada-cataratas-foz-do-iguacu.webp",
    imgCard: "/images/real/promocoes/restaurante-aipim-gastronomia-buffet-almoco-pousada-cataratas-foz-do-iguacu.webp",
    cor: "dark",
    ativa: true,
  },
];

/** As promoções anunciadas, por ordem. */
export const promosAtivas = (): Promo[] => promos().filter((p) => p.ativa && vigente(p));

// Slugs que abrem o carrossel da home, por esta ordem (os que estiverem
// vigentes). As restantes seguem na ordem da lista. Não afeta /promocoes.
const PRIMEIRO_NO_CARROSSEL = ["reveillon-2027", "verao-em-familia"];

/** O carrossel de ofertas da home, por baixo do hero: todas as vigentes. */
export const promosCarrossel = (): Promo[] => {
  const ativas = promosAtivas();
  return [
    ...PRIMEIRO_NO_CARROSSEL.flatMap((slug) => ativas.filter((p) => p.slug === slug)),
    ...ativas.filter((p) => !PRIMEIRO_NO_CARROSSEL.includes(p.slug)),
  ];
};

/** O que a promo inclui, numa frase só de factos: o destaque (se o número ainda
 *  não estiver nos benefícios) + os benefícios. Para o Offer e o llms.txt.
 *  `semPreco` deixa de fora os destaques em R$. */
export function promoResumo(p: ProdutoDetail, { semPreco = false } = {}): string {
  const beneficios = p.beneficios.map((b) => b.texto);
  const destaques = (Array.isArray(p.destaque) ? p.destaque : [p.destaque])
    .filter((d) => {
      const n = d.valor.replace(/\D/g, "").replace(/^0+/, "");
      const preco = d.valor.startsWith("R$");
      return !(preco && semPreco) && !beneficios.some((b) => new RegExp(`\\b${n}\\b`).test(b));
    })
    .map((d) => [d.label, d.valor.replace(/^0+(?=\d)/, ""), d.nota].filter(Boolean).join(" "));
  return [...destaques, ...beneficios].join("; ") + ".";
}

/** Vigentes com prazo, a que acaba primeiro à frente ("Por tempo limitado" em /promocoes). */
export const promosLimitadas = (): (Promo & { fim: string })[] =>
  promosAtivas()
    .filter((p): p is Promo & { fim: string } => !!p.fim)
    .sort((a, b) => a.fim.localeCompare(b.fim));

/** Vigentes sem prazo, na ordem da lista ("Ofertas da pousada" em /promocoes). */
export const promosPermanentes = (): Promo[] => promosAtivas().filter((p) => !p.fim);

/** Dia e mês de `fim` para mostrar: 31/12 (pt/es) ou Dec 31 (en). */
export function dataFim(fim: string, lang: string): string {
  const d = new Date(`${fim}T12:00:00Z`);
  return lang === "en"
    ? new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", timeZone: "UTC" }).format(d)
    : new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(d);
}

/** Data de fim (AAAA-MM-DD) da promo com este slug, se tiver prazo. */
export function fimDaPromo(slug: string): string | undefined {
  const comPrazo: { slug: string; fim?: string }[] = [PROMO_SAZONAL.atual, ...PROMO_SAZONAL.anteriores, ...promos()];
  return comPrazo.find((p) => p.slug === slug && p.fim)?.fim;
}

/** A promo deste slug já passou do `fim`? (Página de detalhe: aviso + noindex.) */
export function promoEncerrada(slug: string, agora: Date = new Date()): boolean {
  const fim = fimDaPromo(slug);
  return !!fim && !vigente({ fim }, agora);
}

/** Junta a promo aos seus textos no idioma pedido. */
export function promoTexto(dict: Dictionary, p: Promo) {
  return dict.promos[p.key];
}

/** Cores de marca dos botões, para não repetir os hex nas páginas. */
export const PROMO_BTN_BG: Record<Promo["cor"], string> = {
  accent: "#C79A6A",
  dark: "#143C7A",
};

// Pop-up da home. Arte "Reserve direto e ganhe 10% OFF" (cupom CATARATAS10),
// numa versão por idioma (…-pt.webp / -es.webp / -en.webp). Não tem mês nem
// parque impressos, por isso não caduca sozinha: fica ligado enquanto o cupom
// valer no motor.
//
// 👉 PARA TROCAR A ARTE: gerar as três imagens, apontar "base" para o prefixo
//    comum (sem o -pt/-es/-en.webp) e ajustar os textos alternativos, o link e
//    as medidas em components/home/PromoPopup.tsx. Para desligar: ativo: false.
export const PROMO_POPUP = {
  ativo: true,
  base: "/images/real/home/promo-reserve-direto-10-off-cupom-cataratas10-pousada-cataratas-foz-do-iguacu",
} as const;

// Pop-up de temporada: enquanto estiver vigente (até `fim`, inclusive), toma o
// lugar do pop-up acima; no dia seguinte volta sozinho o "10% OFF". Arte
// quadrada com fundo transparente, a mesma nos três idiomas. O clique leva à
// página da promo (/promocao/<slug>), que é o "Saiba mais" da arte.
// 👉 Para desligar antes do prazo: ativo: false.
export const PROMO_POPUP_TEMPORADA = {
  ativo: true,
  slug: "reveillon-2027",
  fim: "2026-12-31",
  src: "/images/promos/reveillon-2027-popup-pousada-cataratas-foz-do-iguacu.webp",
  width: 1200,
  height: 1200,
  alt: {
    pt: "Réveillon 2027 na Pousada Cataratas em Foz do Iguaçu: quartos para até 5 pessoas e 1 criança de até 10 anos grátis — saiba mais",
    es: "Año Nuevo 2027 en la Pousada Cataratas en Foz de Iguazú: habitaciones para hasta 5 personas y 1 niño de hasta 10 años gratis — más información",
    en: "New Year's Eve 2027 at Pousada Cataratas in Foz do Iguaçu: rooms for up to 5 guests and 1 child up to 10 stays free — find out more",
  } as Record<string, string>,
};
