import type { MetadataRoute } from "next";
import { locales, defaultLocale, localePath } from "@/i18n/config";
import { siteUrl } from "@/i18n/seo";
import {
  quartoRooms,
  atracaoDetails,
  artigoDetails,
  produtoDetails,
} from "@/lib/data";
import { promoEncerrada } from "@/lib/promos";

// Regenera de hora a hora para tirar as promos que passaram do `fim`.
export const revalidate = 3600;

// <lastmod> de todas as URLs. Data fixa de propósito: `new Date()` mudaria a
// cada regeneração (de hora a hora) e o Google deixa de confiar num lastmod que
// muda sem o conteúdo mudar. 👉 Atualizar esta data ao publicar mudanças de conteúdo.
const LAST_MODIFIED = new Date("2026-12-09");

// Rutas fijas (sin prefijo de idioma). Los slugs de las rutas dinámicas son
// iguales en los tres idiomas (Fase 1), así que solo cambia el prefijo.
const staticPaths = [
  "/",
  "/quartos",
  "/galeria",
  "/promocoes",
  "/grupos",
  "/atracoes",
  "/blog",
  "/politica-de-privacidade",
];

function allPaths(): string[] {
  const paths = [...staticPaths];
  Object.keys(quartoRooms).forEach((s) => paths.push(`/quartos/${s}`));
  Object.keys(atracaoDetails).forEach((s) => paths.push(`/atracoes/${s}`));
  Object.keys(artigoDetails).forEach((s) => paths.push(`/blog/${s}`));
  Object.keys(produtoDetails)
    .filter((s) => !promoEncerrada(s))
    .forEach((s) => paths.push(`/promocao/${s}`));
  return paths;
}

export default function sitemap(): MetadataRoute.Sitemap {
  return allPaths().map((path) => {
    const languages: Record<string, string> = {};
    for (const l of locales) languages[l] = `${siteUrl}${localePath(l, path)}`;
    languages["x-default"] = `${siteUrl}${localePath(defaultLocale, path)}`;
    return {
      // URL canónica de la entrada = variante en portugués (idioma por defecto).
      url: `${siteUrl}${localePath(defaultLocale, path)}`,
      lastModified: LAST_MODIFIED,
      alternates: { languages },
    };
  });
}
