// Cliente Supabase da área interna /controle (somente no servidor).
//
// - Lê SUPABASE_URL e SUPABASE_ANON_KEY em tempo de execução (variáveis de
//   ambiente do servidor na Hostinger). Não são NEXT_PUBLIC_: nunca vão para o
//   navegador nem ficam gravadas no build.
// - Sessão em cookies via @supabase/ssr.
// - Todas as consultas vão para o schema exclusivo pousada_controle.
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export const CONTROLE_SCHEMA = "pousada_controle";

export function supabaseConfigurado(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
}

export async function criarClienteControle() {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("SUPABASE_URL / SUPABASE_ANON_KEY não configuradas.");
  }
  const cookieStore = await cookies();
  return createServerClient(url, anonKey, {
    db: { schema: CONTROLE_SCHEMA },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(lista) {
        // Em Server Components não é possível gravar cookies (só em Server
        // Actions / Route Handlers). Todas as operações que podem renovar a
        // sessão rodam em Server Actions, onde a gravação funciona.
        try {
          lista.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          /* chamado de um Server Component: ignorar */
        }
      },
    },
  });
}

// Só verifica se existe o cookie de sessão do Supabase (sb-<ref>-auth-token,
// às vezes dividido em .0/.1). Não valida nem renova: a validação real é feita
// em cada Server Action com auth.getUser() e, no banco, pelas políticas RLS.
export async function temCookieDeSessao(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
}
