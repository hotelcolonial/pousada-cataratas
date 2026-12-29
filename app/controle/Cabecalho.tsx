import Image from "next/image";
import { sair } from "./actions";

export default function Cabecalho({ email }: { email?: string }) {
  return (
    <header className="ctl-header">
      <div className="ctl-header-inner">
        <div className="ctl-brand">
          <Image
            src="/images/pousada-logo-preto.webp"
            alt="Pousada Cataratas"
            width={300}
            height={130}
            priority
            className="ctl-logo"
          />
          <div className="ctl-brand-text">
            <span className="ctl-brand-title">Ingressos Aquamania</span>
            <span className="ctl-brand-sub">Verão em Família</span>
          </div>
        </div>
        {email && (
          <form action={sair} className="ctl-header-actions">
            <span className="ctl-user" title={email}>
              {email}
            </span>
            <button type="submit" className="ctl-btn ctl-btn-outline ctl-btn-sm">
              Sair
            </button>
          </form>
        )}
      </div>
    </header>
  );
}
