// Layout raiz próprio da área interna /controle (fora de app/[lang]).
// Propositalmente SEM header, footer, WhatsApp, chatbot Asksuite, banner de
// cookies, GTM ou qualquer pixel: estas visitas não são medidas em GA4,
// Google Ads, Meta nem TikTok. Somente em português.
import type { Metadata, Viewport } from "next";
import "./controle.css";

export const metadata: Metadata = {
  title: "Controle Aquamania · Pousada Cataratas",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
  referrer: "same-origin",
  icons: { icon: [{ url: "/favicon.ico", sizes: "any" }] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function ControleLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className="ctl-body" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
