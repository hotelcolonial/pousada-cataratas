import { getProdutos } from "@/lib/data";
import { promoResumo, promosLimitadas, promosPermanentes, type Promo } from "@/lib/promos";
import { siteUrl } from "@/i18n/seo";
import { localePath } from "@/i18n/config";

// /llms.txt: resumo do site para assistentes de IA. O texto é fixo, exceto
// "Promoções vigentes", que sai de lib/promos.ts + lib/data.ts. É gerado a cada
// pedido, para uma promo vencida desaparecer logo.
export const dynamic = "force-dynamic";

const data = (iso: string) => iso.split("-").reverse().join("/");

const vigencia = ({ fim }: Promo) => (fim ? `até ${data(fim)}` : "sem data de término");

function promocoes(): string {
  const produtos = getProdutos("pt");
  const itens = [...promosLimitadas(), ...promosPermanentes()].map((promo) => {
    const p = produtos[promo.slug];
    return [
      `### ${p.name}`,
      "",
      `- Inclui: ${promoResumo(p)}`,
      ...(p.obs ? [`- Condições: ${p.obs}`] : []),
      `- Vigência: ${vigencia(promo)}`,
      `- URL: ${siteUrl}${localePath("pt", `/promocao/${promo.slug}`)}`,
    ].join("\n");
  });
  return itens.length ? `## Promoções vigentes\n\n${itens.join("\n\n")}\n\n` : "";
}

const ANTES = `# Pousada Cataratas

> Pousada no centro de Foz do Iguaçu (Paraná, Brasil), com 27 quartos para 2 a 5 hóspedes, café da manhã incluso, estacionamento gratuito, piscina e recepção 24 horas. Fica a 100 m da Av. das Cataratas, o caminho direto para o Parque Nacional do Iguaçu (cerca de 35 minutos de carro).

Também conhecida como "Hotel e Pousada Cataratas". Razão social: Pousada Bella Foz. Faz parte do grupo Méritum Hotéis.

## Dados principais

- Endereço: R. Parigot de Souza, 180 - Vila Yolanda, Foz do Iguaçu - PR, 85853-270, Brasil
- Telefone: 0800 002 9215
- E-mail de reservas: reservas@pousadacataratas.com.br
- Check-in: 13:00 · Check-out: 11:00
- Recepção: 24 horas
- Idiomas do site: português, espanhol e inglês
- Mapa: https://www.google.com/maps?cid=9336784945676779755

## Localização

- No centro de Foz do Iguaçu, do lado brasileiro da Tríplice Fronteira (Brasil, Argentina e Paraguai).
- A 100 m da Av. das Cataratas, a via que leva direto ao Parque Nacional do Iguaçu.
- O Parque Nacional do Iguaçu (Cataratas do Iguaçu) fica a cerca de 35 minutos de carro. Não é possível ir a pé.

## Quartos

- Quarto Duplo: até 2 hóspedes, 13 m², cama de casal
- Quarto Triplo: até 3 hóspedes, 18 m², cama de casal e cama de solteiro
- Quarto Quádruplo: até 4 hóspedes, 22 m², 1 cama de casal e 2 camas de solteiro
- Quarto Quíntuplo: até 5 hóspedes, 26 m², 1 cama de casal e 3 camas de solteiro

Todos os quartos têm ar-condicionado, Wi-Fi grátis, TV, frigobar, cofre, secador de cabelo, banheiro privativo e roupa de cama e toalhas. O café da manhã está incluso na diária.

## Serviços

- Café da manhã incluso
- Estacionamento gratuito para veículos e motos
- Piscina
- Wi-Fi grátis
- Espaço Kids
- Recepção 24 horas
- Lavanderia (com custo à parte)
- Hospedagem para grupos (excursões, equipes esportivas, empresas e agências)

`;

const DEPOIS = `## Páginas principais

### Português
- [Início](https://pousadacataratas.com.br/pt)
- [Quartos](https://pousadacataratas.com.br/pt/quartos)
- [Promoções](https://pousadacataratas.com.br/pt/promocoes)
- [Galeria](https://pousadacataratas.com.br/pt/galeria)
- [Atrações](https://pousadacataratas.com.br/pt/atracoes)
- [Grupos](https://pousadacataratas.com.br/pt/grupos)
- [Blog](https://pousadacataratas.com.br/pt/blog)

### Español
- [Inicio](https://pousadacataratas.com.br/es)
- [Habitaciones](https://pousadacataratas.com.br/es/quartos)
- [Promociones](https://pousadacataratas.com.br/es/promocoes)
- [Galería](https://pousadacataratas.com.br/es/galeria)
- [Atracciones](https://pousadacataratas.com.br/es/atracoes)
- [Grupos](https://pousadacataratas.com.br/es/grupos)
- [Blog](https://pousadacataratas.com.br/es/blog)

### English
- [Home](https://pousadacataratas.com.br/en)
- [Rooms](https://pousadacataratas.com.br/en/quartos)
- [Special offers](https://pousadacataratas.com.br/en/promocoes)
- [Gallery](https://pousadacataratas.com.br/en/galeria)
- [Attractions](https://pousadacataratas.com.br/en/atracoes)
- [Groups](https://pousadacataratas.com.br/en/grupos)
- [Blog](https://pousadacataratas.com.br/en/blog)
`;

export function GET() {
  return new Response(ANTES + promocoes() + DEPOIS, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
