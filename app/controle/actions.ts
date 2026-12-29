"use server";

// Server Actions da área /controle. Toda leitura/escrita passa por aqui:
// 1) valida a sessão no Supabase Auth (auth.getUser) — e renova o token quando
//    preciso, gravando os cookies (só é possível em Server Actions);
// 2) confere que é o usuário autorizado; outro usuário → sessão encerrada;
// 3) o banco ainda exige o mesmo e-mail nas políticas RLS.
import { redirect } from "next/navigation";
import { criarClienteControle, supabaseConfigurado } from "@/lib/controle/supabase";
import {
  EMAIL_AUTORIZADO,
  intervaloMes,
  validar,
  type DadosForm,
  type ErrosCampos,
  type Registro,
} from "@/lib/controle/registro";

const TABELA = "aquamania_ingressos";
const COLUNAS =
  "id, numero_reserva, check_in, check_out, adultos, criancas, quantidade_ingressos, observacoes, created_at";

export type FalhaAcesso = { ok: false; acesso: "sem-sessao" | "nao-autorizado" };
export type Falha = { ok: false; acesso?: undefined; mensagem: string; erros?: ErrosCampos };

const MSG_CONFIG =
  "O sistema não está configurado (variáveis SUPABASE_URL / SUPABASE_ANON_KEY ausentes no servidor).";
const MSG_ERRO = "Não foi possível concluir a operação. Tente novamente.";

type Cliente = Awaited<ReturnType<typeof criarClienteControle>>;

async function exigirAcesso(): Promise<
  { ok: true; supabase: Cliente } | FalhaAcesso | Falha
> {
  if (!supabaseConfigurado()) return { ok: false, mensagem: MSG_CONFIG };
  const supabase = await criarClienteControle();
  const { data, error } = await supabase.auth.getUser();
  const user = data?.user;
  if (error || !user) {
    // Limpa cookies inválidos/expirados (só nesta sessão local).
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
    return { ok: false, acesso: "sem-sessao" };
  }
  if ((user.email ?? "").toLowerCase() !== EMAIL_AUTORIZADO) {
    // scope "local": encerra só esta sessão, sem deslogar o usuário das
    // outras apps que usam o mesmo projeto.
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
    return { ok: false, acesso: "nao-autorizado" };
  }
  return { ok: true, supabase };
}

function mensagemDuplicado(numero: string) {
  return `Já existe um registro com o nº de reserva "${numero}". Use a busca para encontrá-lo e editar, se for o caso.`;
}

function traduzirErroBanco(
  error: { code?: string; message?: string },
  numero: string,
): Falha {
  if (error.code === "23505")
    return {
      ok: false,
      mensagem: mensagemDuplicado(numero),
      erros: { numero_reserva: "Nº de reserva já registrado." },
    };
  if (error.code === "23514")
    return { ok: false, mensagem: "Confira os dados: há algum valor fora do permitido (datas, adultos ou ingressos)." };
  if (error.code === "42501" || error.code === "PGRST301")
    return { ok: false, mensagem: "Sem permissão para esta operação." };
  if (error.code === "PGRST106" || error.code === "3F000")
    return { ok: false, mensagem: "O schema pousada_controle não está exposto na Data API do Supabase." };
  console.error("[controle] erro do banco:", error.code, error.message);
  return { ok: false, mensagem: MSG_ERRO };
}

// ---------------------------------------------------------------------------
// Login / logout
// ---------------------------------------------------------------------------
export type EstadoLogin = { erro?: string; email?: string };

export async function entrar(_prev: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const senha = String(formData.get("senha") ?? "");
  if (!email || !senha) return { erro: "Informe e-mail e senha.", email };
  if (!supabaseConfigurado()) return { erro: MSG_CONFIG, email };

  const supabase = await criarClienteControle();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error || !data.user) {
    return { erro: "E-mail ou senha incorretos.", email };
  }
  if ((data.user.email ?? "").toLowerCase() !== EMAIL_AUTORIZADO) {
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
    return { erro: "Acesso não autorizado.", email };
  }
  redirect("/controle");
}

export async function sair(): Promise<void> {
  if (supabaseConfigurado()) {
    const supabase = await criarClienteControle();
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  }
  redirect("/controle/login");
}

// ---------------------------------------------------------------------------
// Dados
// ---------------------------------------------------------------------------
export type Filtros = { mes: string; busca: string };

function escaparIlike(s: string) {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export async function listarRegistros(
  filtros: Filtros,
): Promise<{ ok: true; registros: Registro[] } | FalhaAcesso | Falha> {
  const acesso = await exigirAcesso();
  if (!acesso.ok) return acesso;
  const { supabase } = acesso;

  const busca = String(filtros?.busca ?? "").trim().slice(0, 60);
  const intervalo = filtros?.mes ? intervaloMes(filtros.mes) : null;

  const registros: Registro[] = [];
  const PAGINA = 1000;
  for (let inicio = 0; ; inicio += PAGINA) {
    let q = supabase
      .from(TABELA)
      .select(COLUNAS)
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(inicio, inicio + PAGINA - 1);
    if (intervalo) q = q.gte("created_at", intervalo.de).lt("created_at", intervalo.ate);
    if (busca) q = q.ilike("numero_reserva", `%${escaparIlike(busca)}%`);
    const { data, error } = await q;
    if (error) return traduzirErroBanco(error, "");
    registros.push(...((data ?? []) as Registro[]));
    if (!data || data.length < PAGINA) break;
  }
  return { ok: true, registros };
}

export async function criarRegistro(
  form: DadosForm,
): Promise<{ ok: true } | FalhaAcesso | Falha> {
  const v = validar(form);
  if (!v.ok) return { ok: false, mensagem: "Confira os campos destacados.", erros: v.erros };
  const acesso = await exigirAcesso();
  if (!acesso.ok) return acesso;

  const { error } = await acesso.supabase.from(TABELA).insert(v.dados);
  if (error) return traduzirErroBanco(error, v.dados.numero_reserva);
  return { ok: true };
}

export async function atualizarRegistro(
  id: string,
  form: DadosForm,
): Promise<{ ok: true } | FalhaAcesso | Falha> {
  const v = validar(form);
  if (!v.ok) return { ok: false, mensagem: "Confira os campos destacados.", erros: v.erros };
  const acesso = await exigirAcesso();
  if (!acesso.ok) return acesso;

  const { data, error } = await acesso.supabase
    .from(TABELA)
    .update(v.dados)
    .eq("id", String(id))
    .select("id");
  if (error) return traduzirErroBanco(error, v.dados.numero_reserva);
  if (!data || data.length === 0)
    return { ok: false, mensagem: "Registro não encontrado (talvez já tenha sido apagado)." };
  return { ok: true };
}

export async function apagarRegistro(id: string): Promise<{ ok: true } | FalhaAcesso | Falha> {
  const acesso = await exigirAcesso();
  if (!acesso.ok) return acesso;
  const { data, error } = await acesso.supabase
    .from(TABELA)
    .delete()
    .eq("id", String(id))
    .select("id");
  if (error) return traduzirErroBanco(error, "");
  if (!data || data.length === 0)
    return { ok: false, mensagem: "Registro não encontrado (talvez já tenha sido apagado)." };
  return { ok: true };
}
