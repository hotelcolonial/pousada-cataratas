// Tipos, validação e formatação dos registros de ingressos Aquamania.
// Usado tanto no navegador (formulário) quanto no servidor (Server Actions).

// Único usuário com acesso à área /controle (o RLS no banco exige o mesmo).
export const EMAIL_AUTORIZADO = "recepcao1@pousadacataratas.com.br";

export const FUSO = "America/Sao_Paulo";

export type Registro = {
  id: string;
  numero_reserva: string;
  check_in: string; // AAAA-MM-DD
  check_out: string; // AAAA-MM-DD
  adultos: number;
  criancas: number;
  quantidade_ingressos: number;
  observacoes: string | null;
  created_at: string; // ISO (data de entrega)
};

// Valores do formulário (como vêm dos inputs).
export type DadosForm = {
  numero_reserva: string;
  check_in: string;
  check_out: string;
  adultos: string;
  criancas: string;
  quantidade_ingressos: string;
  observacoes: string;
};

export type DadosValidos = Omit<Registro, "id" | "created_at">;

export type ErrosCampos = Partial<Record<keyof DadosForm, string>>;

export const FORM_VAZIO: DadosForm = {
  numero_reserva: "",
  check_in: "",
  check_out: "",
  adultos: "1",
  criancas: "0",
  quantidade_ingressos: "1",
  observacoes: "",
};

export function registroParaForm(r: Registro): DadosForm {
  return {
    numero_reserva: r.numero_reserva,
    check_in: r.check_in,
    check_out: r.check_out,
    adultos: String(r.adultos),
    criancas: String(r.criancas),
    quantidade_ingressos: String(r.quantidade_ingressos),
    observacoes: r.observacoes ?? "",
  };
}

const RE_DATA = /^\d{4}-\d{2}-\d{2}$/;

function dataValida(s: string): boolean {
  if (!RE_DATA.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function inteiro(s: string, padrao: number | null): number | null {
  const t = String(s ?? "").trim();
  if (t === "") return padrao;
  if (!/^\d+$/.test(t)) return NaN;
  return Number(t);
}

export function validar(
  f: DadosForm,
): { ok: true; dados: DadosValidos } | { ok: false; erros: ErrosCampos } {
  const erros: ErrosCampos = {};
  const numero = String(f.numero_reserva ?? "").trim();
  if (!numero) erros.numero_reserva = "Informe o nº da reserva.";
  else if (numero.length > 60) erros.numero_reserva = "Máximo de 60 caracteres.";

  const checkIn = String(f.check_in ?? "").trim();
  const checkOut = String(f.check_out ?? "").trim();
  if (!checkIn) erros.check_in = "Informe o check-in.";
  else if (!dataValida(checkIn)) erros.check_in = "Data inválida.";
  if (!checkOut) erros.check_out = "Informe o check-out.";
  else if (!dataValida(checkOut)) erros.check_out = "Data inválida.";
  else if (!erros.check_in && checkOut <= checkIn)
    erros.check_out = "O check-out deve ser depois do check-in.";

  const adultos = inteiro(f.adultos, null);
  if (adultos === null || Number.isNaN(adultos) || adultos < 1 || adultos > 99)
    erros.adultos = "Mínimo 1 adulto.";
  const criancas = inteiro(f.criancas, 0);
  if (criancas === null || Number.isNaN(criancas) || criancas > 99)
    erros.criancas = "Número inválido.";
  const ingressos = inteiro(f.quantidade_ingressos, 1);
  if (ingressos === null || Number.isNaN(ingressos) || ingressos < 1 || ingressos > 99)
    erros.quantidade_ingressos = "Mínimo 1 ingresso.";

  const obs = String(f.observacoes ?? "").trim();
  if (obs.length > 1000) erros.observacoes = "Máximo de 1000 caracteres.";

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return {
    ok: true,
    dados: {
      numero_reserva: numero,
      check_in: checkIn,
      check_out: checkOut,
      adultos: adultos as number,
      criancas: criancas as number,
      quantidade_ingressos: ingressos as number,
      observacoes: obs || null,
    },
  };
}

// "2026-12-18" -> "18/12/2026"
export function formatarData(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return a && m && d ? `${d}/${m}/${a}` : iso;
}

const fmtEntrega = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const fmtEntregaHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

// Data de entrega (created_at) no fuso de Foz: dd/mm/aaaa
export function formatarEntrega(ts: string): string {
  return fmtEntrega.format(new Date(ts));
}
export function formatarEntregaComHora(ts: string): string {
  return fmtEntregaHora.format(new Date(ts));
}

// Mês atual (AAAA-MM) no fuso de Foz.
export function mesAtual(agora = new Date()): string {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(agora);
  const a = p.find((x) => x.type === "year")?.value;
  const m = p.find((x) => x.type === "month")?.value;
  return `${a}-${m}`;
}

// Últimos `n` meses (AAAA-MM), do mais recente ao mais antigo.
export function ultimosMeses(atual: string, n = 24): string[] {
  let [a, m] = atual.split("-").map(Number);
  const meses: string[] = [];
  for (let i = 0; i < n; i++) {
    meses.push(`${a}-${String(m).padStart(2, "0")}`);
    m -= 1;
    if (m === 0) {
      m = 12;
      a -= 1;
    }
  }
  return meses;
}

const NOMES_MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];
export function nomeMes(mes: string): string {
  const [a, m] = mes.split("-").map(Number);
  const nome = NOMES_MESES[m - 1] ?? mes;
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)} de ${a}`;
}

// Intervalo [início, fim) de um mês AAAA-MM no horário de Foz (UTC-03:00,
// sem horário de verão desde 2019).
export function intervaloMes(mes: string): { de: string; ate: string } | null {
  if (!/^\d{4}-\d{2}$/.test(mes)) return null;
  const [a, m] = mes.split("-").map(Number);
  if (m < 1 || m > 12) return null;
  const prox = m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, "0")}`;
  return { de: `${mes}-01T00:00:00-03:00`, ate: `${prox}-01T00:00:00-03:00` };
}
