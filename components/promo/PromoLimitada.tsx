import { localePath } from "@/i18n/config";
import { bookingUrl, type BookingOffer } from "@/lib/booking";
import type { Destaque } from "@/lib/data";
import type { Promo } from "@/lib/promos";
import type { PromoCardTexto } from "@/components/promo/PromoCard";

// Card compacto das promos com prazo, em /promocoes ("Por tempo limitado"): a
// arte da campanha inteira à esquerda e o texto ao lado; em telemóvel a arte
// fica em cima. Estilos em app/[lang]/promocoes/promocoes.css (.pr-lim).
export default function PromoLimitada({
  promo,
  texto,
  destaque,
  booking,
  validade,
  textos,
  lang,
}: {
  promo: Promo;
  texto: PromoCardTexto;
  destaque?: Destaque | Destaque[];
  /** Datas/cupom do motor desta promo (`booking` em produtoDetails). */
  booking?: BookingOffer;
  /** Etiqueta já traduzida: "Válido até 31/12". */
  validade: string;
  textos: { reservar: string; detalhes: string };
  lang: string;
}) {
  const destaques = destaque ? (Array.isArray(destaque) ? destaque : [destaque]) : [];
  return (
    <article className="pr-lim">
      <div className="pr-lim-arte">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={promo.imgOferta ?? promo.imgCard} alt={texto.altCard} width={768} height={1024} decoding="async" />
      </div>
      <div className="pr-lim-txt">
        <div>
          <span className="pr-lim-val">{validade}</span>
          <h3 className="pr-lim-nome">{texto.name}</h3>
          {texto.sub && <p className="pr-lim-sub">{texto.sub}</p>}
        </div>
        <div>
          {destaques.map((d, i) => (
            <div className="pr-lim-dest" key={i}>
              <span className="pr-lim-num">{d.valor}</span>
              {d.nota && <span className="pr-lim-nota">{d.nota}</span>}
            </div>
          ))}
          <div className="pr-lim-botoes">
            <a href={bookingUrl(lang, booking)} target="_blank" rel="noopener noreferrer" className="pr-btn">{textos.reservar}</a>
            <a href={localePath(lang, "/promocao/" + promo.slug)} className="pr-btn pr-btn-linha">{textos.detalhes}</a>
          </div>
        </div>
      </div>
    </article>
  );
}
