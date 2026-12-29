import Cabecalho from "../Cabecalho";
import LoginForm from "./LoginForm";

export const metadata = { title: "Entrar · Controle Aquamania" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const naoAutorizado = sp.erro === "nao-autorizado";

  return (
    <div className="ctl-shell">
      <Cabecalho />
      <main className="ctl-main ctl-main-login">
        <div className="ctl-card ctl-login-card">
          <h1 className="ctl-h1">Entrar</h1>
          <p className="ctl-muted">Área interna da recepção.</p>
          <LoginForm erroInicial={naoAutorizado ? "Acesso não autorizado." : undefined} />
        </div>
      </main>
    </div>
  );
}
