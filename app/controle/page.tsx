import { redirect } from "next/navigation";
import { temCookieDeSessao } from "@/lib/controle/supabase";
import { EMAIL_AUTORIZADO, mesAtual } from "@/lib/controle/registro";
import Cabecalho from "./Cabecalho";
import Painel from "./Painel";

// A página não traz dados no HTML: sem cookie de sessão vai direto ao login;
// com cookie, o painel busca os registros por Server Action, que valida a
// sessão (e o RLS no banco exige o usuário autorizado).
export default async function ControlePage() {
  if (!(await temCookieDeSessao())) redirect("/controle/login");

  return (
    <div className="ctl-shell">
      <Cabecalho email={EMAIL_AUTORIZADO} />
      <main className="ctl-main">
        <Painel mesAtual={mesAtual()} />
      </main>
    </div>
  );
}
