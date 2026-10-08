// ===================== MOTOR DE RESERVAS — CONFIGURAÇÃO ÚNICA =====================
// Todo link para o motor de reservas do site sai de `bookingUrl()` (abaixo). Nenhum
// componente monta URLs do motor à mão.
//
// Hoje: Niara (de volta desde 08/10/2026). O Omnibees foi usado provisoriamente
// enquanto o Niara estava com erro; a configuração dele fica guardada abaixo.
// 👉 Para usar Omnibees de novo, cambiar provider a 'omnibees'.
//
// O cupom `defaultCoupon` (o mesmo do pop-up "Reserve direto e ganhe 10% OFF") vai
// em TODOS os links: no Omnibees como `Code`, no Niara como `promoCode`. Uma promo
// com cupom próprio (`booking.promoCode` em produtoDetails) substitui-o só nela.
import type { Locale } from "@/i18n/config";

export type BookingProvider = "omnibees" | "niara";

export const BOOKING_CONFIG = {
  // "niara" (padrão) ou "omnibees" (reserva, só se o Niara voltar a falhar).
  provider: "niara" as BookingProvider,

  /** Cupom aplicado em todos os links do motor (CATARATAS10 = 10% OFF reservando direto). */
  defaultCoupon: "CATARATAS10",

  // Motor Niara (o de sempre). Parâmetros calcados da URL de exemplo do motor:
  //   ?endDate=YYYY-MM-DD&rooms[]=a2c2&startDate=YYYY-MM-DD&promoCode=CUPOM
  // Em rooms[], "a<N>" = adultos e "c<M>" = crianças. startDate = check-in,
  // endDate = check-out (ISO). O Niara não recebe idioma.
  niara: {
    base: "https://reservar.pousadacataratas.com.br/hotels/HOTEL_OMNI_53217",
  },

  // Motor Omnibees (guardado, sem uso enquanto provider = "niara"). Modelo:
  //   https://book.omnibees.com/hotelresults?c=7957&q=53217&hotel_folder=&NRooms=1
  //     &CheckIn=DDMMAAAA&CheckOut=DDMMAAAA&ad=2&ch=0&ag=&Code=CUPOM&lang=pt-BR&currencyId=16
  // Testado (07/10/2026): pt-BR, es-ES e en-US funcionam; sem datas o motor abre
  // em hoje → amanhã; `ag` com a idade de UMA criança funciona ("ag=5"). Com
  // várias crianças o Omnibees só lê a primeira idade com vírgula, por isso
  // nesse caso `ag` vai vazio e o hóspede escolhe as idades no motor.
  omnibees: {
    base: "https://book.omnibees.com/hotelresults",
    c: "7957", // cadeia
    q: "53217", // hotel
    currencyId: "16", // reais
    lang: { pt: "pt-BR", es: "es-ES", en: "en-US" } as Record<Locale, string>,
  },
};

/** O que um link do motor pode levar. Tudo opcional: sem nada, abre o motor com o cupom. */
export type BookingOffer = {
  checkin?: string; // ISO AAAA-MM-DD
  checkout?: string; // ISO AAAA-MM-DD
  /** Adultos (2 por padrão no Omnibees). Os formulários do site mandam aqui os "hóspedes". */
  guests?: number;
  children?: number;
  childAges?: number[];
  rooms?: number;
  /** Cupom próprio de uma promo; sem ele vale o `defaultCoupon`. */
  promoCode?: string;
};

// AAAA-MM-DD → DDMMAAAA (formato do Omnibees)
const ddmmaaaa = (iso?: string) => {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}${m[2]}${m[1]}` : "";
};

/** Link do motor de Niara. */
export function niaraUrl({ checkin, checkout, guests, children, promoCode }: BookingOffer = {}) {
  const params: string[] = [];
  if (checkout) params.push(`endDate=${checkout}`);
  if (guests) params.push(`rooms[]=a${guests}${children ? `c${children}` : ""}`);
  if (checkin) params.push(`startDate=${checkin}`);
  if (promoCode) params.push(`promoCode=${encodeURIComponent(promoCode)}`);
  const base = BOOKING_CONFIG.niara.base;
  return params.length ? `${base}?${params.join("&")}` : base;
}

/** Link do motor de Omnibees. Leva sempre todos os parâmetros, mesmo vazios. */
export function omnibeesUrl(lang: Locale | string, { checkin, checkout, guests, children, childAges, rooms, promoCode }: BookingOffer = {}) {
  const o = BOOKING_CONFIG.omnibees;
  const ch = children ?? 0;
  const ag = ch === 1 && childAges?.length === 1 ? String(childAges[0]) : "";
  const params: [string, string][] = [
    ["c", o.c],
    ["q", o.q],
    ["hotel_folder", ""],
    ["NRooms", String(rooms ?? 1)],
    ["CheckIn", ddmmaaaa(checkin)],
    ["CheckOut", ddmmaaaa(checkout)],
    ["ad", String(guests ?? 2)],
    ["ch", String(ch)],
    ["ag", ag],
    ["Code", promoCode ?? ""],
    ["lang", o.lang[lang as Locale] ?? o.lang.pt],
    ["currencyId", o.currencyId],
  ];
  return `${o.base}?${params.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;
}

/**
 * O link do motor de reservas, no motor ativo (`BOOKING_CONFIG.provider`) e com o
 * cupom por defeito. Use SEMPRE esta função para qualquer botão "Reservar".
 */
export function bookingUrl(lang: Locale | string, offer: BookingOffer = {}) {
  const comCupom = { ...offer, promoCode: offer.promoCode || BOOKING_CONFIG.defaultCoupon };
  return BOOKING_CONFIG.provider === "niara" ? niaraUrl(comCupom) : omnibeesUrl(lang, comCupom);
}
