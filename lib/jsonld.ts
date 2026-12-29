// Constructores de datos estructurados schema.org (JSON-LD).
// Todo el texto visible se recibe ya localizado según el idioma de la página.
import { localePath } from "@/i18n/config";
import { siteUrl, siteName, defaultOgImage } from "@/i18n/seo";
import { TRIPADVISOR } from "@/lib/tripadvisor";
import { COMERCIAL } from "@/lib/comercial";

const abs = (path: string) => `${siteUrl}${path}`;

// @id del LodgingBusiness: los demás nodos (BlogPosting.publisher, HotelRoom.
// containedInPlace) lo referencian en vez de repetir otra Organization.
export const LODGING_ID = `${siteUrl}/#lodging`;
const lodgingRef = { "@id": LODGING_ID };

// Ficha de Google Maps de la pousada (mismo cid que el mapa del ContatoStrip).
const MAPS_URL = "https://www.google.com/maps?cid=9336784945676779755";

// Dirección real (igual en los tres idiomas).
const ADDRESS = {
  "@type": "PostalAddress",
  streetAddress: "R. Parigot de Souza, 180 - Vila Yolanda",
  addressLocality: "Foz do Iguaçu",
  addressRegion: "PR",
  postalCode: "85853-270",
  addressCountry: "BR",
};

// Amenities de la pousada, localizadas por idioma (amenityFeature).
const AMENITIES: Record<string, string[]> = {
  pt: [
    "Wi-Fi grátis",
    "Estacionamento",
    "Piscina",
    "Ar-condicionado",
    "Cofre",
    "Café da manhã",
    "Espaço Kids",
    "Recepção 24h",
    "Lavanderia (com custo à parte)",
    "Localização estratégica",
  ],
  es: [
    "Wi-Fi gratis",
    "Estacionamiento",
    "Piscina",
    "Aire acondicionado",
    "Caja fuerte",
    "Desayuno",
    "Espacio Kids",
    "Recepción 24h",
    "Lavandería (con costo aparte)",
    "Ubicación estratégica",
  ],
  en: [
    "Free Wi-Fi",
    "Parking",
    "Swimming pool",
    "Air conditioning",
    "Safe",
    "Breakfast",
    "Kids Space",
    "24-hour reception",
    "Laundry (extra charge)",
    "Strategic location",
  ],
};

// LodgingBusiness (Hotel): entidad principal del sitio. Se inyecta en el layout.
export function lodgingBusinessLd(lang: string, description: string) {
  const amenities = (AMENITIES[lang] ?? AMENITIES.pt).map((name) => ({
    "@type": "LocationFeatureSpecification",
    name,
    value: true,
  }));
  return {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    "@id": LODGING_ID,
    name: siteName,
    alternateName: "Hotel e Pousada Cataratas",
    legalName: "Pousada Bella Foz",
    description,
    url: abs(localePath(lang, "/")),
    image: abs(defaultOgImage),
    logo: abs("/images/pousada-logo.webp"),
    telephone: COMERCIAL.telefone,
    email: COMERCIAL.email,
    hasMap: MAPS_URL,
    openingHours: "Mo-Su 00:00-23:59", // recepção 24h
    priceRange: "R$320–R$620",
    address: ADDRESS,
    geo: {
      "@type": "GeoCoordinates",
      latitude: -25.5555564,
      longitude: -54.5682326,
    },
    starRating: { "@type": "Rating", ratingValue: 3 },
    numberOfRooms: 27,
    checkinTime: "13:00",
    checkoutTime: "11:00",
    amenityFeature: amenities,
    availableLanguage: ["pt-BR", "es", "en"],
    sameAs: [
      "https://www.instagram.com/pousadacataratas/",
      "https://www.facebook.com/pousadacataratasfoz",
      TRIPADVISOR.reviewUrl,
    ],
  };
}

// BlogPosting para las páginas de artículo.
export function articleLd(opts: {
  lang: string;
  slug: string;
  title: string;
  description: string;
  image: string;
  author: string;
  datePublished?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: opts.title,
    description: opts.description,
    image: abs(opts.image),
    author: { "@type": "Organization", name: opts.author },
    publisher: lodgingRef,
    ...(opts.datePublished
      ? { datePublished: opts.datePublished, dateModified: opts.datePublished }
      : {}),
    mainEntityOfPage: abs(localePath(opts.lang, `/blog/${opts.slug}`)),
    inLanguage: opts.lang,
  };
}

// HotelRoom por cuarto. Sin precio: la tarifa cambia por fecha y la da el motor
// de reservas. `bed` solo se emite cuando se conoce el tipo de cama.
export function hotelRoomLd(opts: {
  lang: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  maxGuests: number;
  sizeM2: number;
  beds?: { type: string; count: number }[];
  amenities: string[];
}) {
  const url = abs(localePath(opts.lang, `/quartos/${opts.slug}`));
  return {
    "@context": "https://schema.org",
    "@type": "HotelRoom",
    "@id": `${url}#room`,
    name: opts.name,
    description: opts.description,
    image: abs(opts.image),
    url,
    occupancy: { "@type": "QuantitativeValue", maxValue: opts.maxGuests },
    floorSize: { "@type": "QuantitativeValue", value: opts.sizeM2, unitCode: "MTK" },
    ...(opts.beds?.length
      ? {
          bed: opts.beds.map((b) => ({
            "@type": "BedDetails",
            typeOfBed: b.type,
            numberOfBeds: b.count,
          })),
        }
      : {}),
    amenityFeature: opts.amenities.map((name) => ({
      "@type": "LocationFeatureSpecification",
      name,
      value: true,
    })),
    containedInPlace: lodgingRef,
  };
}

// TouristAttraction para las páginas de atracciones. Sin distancias desde la
// pousada (no confirmadas). geo = ficha del lugar en Google Maps.
export function touristAttractionLd(opts: {
  lang: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  geo: { lat: number; lng: number };
}) {
  return {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    name: opts.name,
    description: opts.description,
    image: abs(opts.image),
    geo: { "@type": "GeoCoordinates", latitude: opts.geo.lat, longitude: opts.geo.lng },
    url: abs(localePath(opts.lang, `/atracoes/${opts.slug}`)),
  };
}

// Offer de una promo vigente. Sin precio: la tarifa la da el motor de reservas.
// `fim` (AAAA-MM-DD, hora de Brasilia) solo sale si la promo lo tiene.
export function promoOfferLd(opts: {
  lang: string;
  slug: string;
  name: string;
  description: string;
  fim?: string;
}) {
  const url = abs(localePath(opts.lang, `/promocao/${opts.slug}`));
  return {
    "@type": "Offer",
    "@id": `${url}#offer`,
    name: opts.name,
    description: opts.description,
    url,
    ...(opts.fim ? { validThrough: `${opts.fim}T23:59:59-03:00` } : {}),
    seller: lodgingRef,
  };
}

// makesOffer sobre el mismo @id del LodgingBusiness del layout. Va solo en
// /promocoes (que se regenera cada hora) y no en el layout: las páginas
// estáticas seguirían anunciando promos vencidas.
export function makesOfferLd(lang: string, offers: object[]) {
  return {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    "@id": LODGING_ID,
    name: siteName,
    url: abs(localePath(lang, "/")),
    image: abs(defaultOgImage),
    telephone: COMERCIAL.telefone,
    address: ADDRESS,
    makesOffer: offers,
  };
}

// FAQPage: mismas preguntas y respuestas que se ven en la página.
export function faqLd(lang: string, itens: { pergunta: string; resposta: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: lang,
    mainEntity: itens.map((i) => ({
      "@type": "Question",
      name: i.pergunta,
      acceptedAnswer: { "@type": "Answer", text: i.resposta },
    })),
  };
}

// BreadcrumbList para páginas interiores. `items` en orden: raíz → actual.
export function breadcrumbLd(
  lang: string,
  items: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: abs(localePath(lang, it.path)),
    })),
  };
}

// Convierte la fecha canónica en portugués ("7 de Julho, 2026") a ISO 8601.
const PT_MONTHS: Record<string, number> = {
  janeiro: 1, fevereiro: 2, março: 3, marco: 3, abril: 4, maio: 5,
  junho: 6, julho: 7, agosto: 8, setembro: 9, outubro: 10,
  novembro: 11, dezembro: 12,
};
export function ptDateToISO(s: string): string | undefined {
  const m = s.match(/(\d{1,2})\s+de\s+([A-Za-zçÇãÃ]+),?\s+(\d{4})/i);
  if (!m) return undefined;
  const month = PT_MONTHS[m[2].toLowerCase()];
  if (!month) return undefined;
  return `${m[3]}-${String(month).padStart(2, "0")}-${String(Number(m[1])).padStart(2, "0")}`;
}
