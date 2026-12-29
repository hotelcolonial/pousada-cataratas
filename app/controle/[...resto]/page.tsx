import { redirect } from "next/navigation";

// Qualquer outra subrota de /controle volta ao painel (que, sem sessão,
// manda para /controle/login). Nenhuma delas mostra dados.
export default function ControleRestoPage() {
  redirect("/controle");
}
