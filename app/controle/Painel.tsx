"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  apagarRegistro,
  atualizarRegistro,
  criarRegistro,
  listarRegistros,
  type FalhaAcesso,
  type Falha,
} from "./actions";
import {
  FORM_VAZIO,
  formatarData,
  formatarEntrega,
  formatarEntregaComHora,
  nomeMes,
  registroParaForm,
  ultimosMeses,
  validar,
  type DadosForm,
  type ErrosCampos,
  type Registro,
} from "@/lib/controle/registro";

type Resultado = { ok: true } | FalhaAcesso | Falha;

// Sessão inválida/expirada ou usuário errado → volta ao login (recarga completa).
function tratarAcesso(r: { ok: boolean; acesso?: string }): boolean {
  if (!r.ok && r.acesso === "sem-sessao") {
    window.location.replace("/controle/login");
    return true;
  }
  if (!r.ok && r.acesso === "nao-autorizado") {
    window.location.replace("/controle/login?erro=nao-autorizado");
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// CSV (separado por ponto e vírgula, UTF-8 com BOM → abre certo no Excel)
// ---------------------------------------------------------------------------
function celulaCsv(v: string | number): string {
  let s = String(v ?? "");
  // Evita que o Excel interprete o texto como fórmula.
  if (/^[=+@\t\r]/.test(s)) s = `'${s}`;
  if (/[;"\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

function exportarCsv(registros: Registro[], mes: string) {
  const cab = [
    "Nº reserva",
    "Check-in",
    "Check-out",
    "Adultos",
    "Crianças",
    "Ingressos",
    "Data de entrega",
    "Observações",
  ];
  const linhas = registros.map((r) =>
    [
      r.numero_reserva,
      formatarData(r.check_in),
      formatarData(r.check_out),
      r.adultos,
      r.criancas,
      r.quantidade_ingressos,
      formatarEntrega(r.created_at),
      (r.observacoes ?? "").replace(/\r?\n/g, " "),
    ]
      .map(celulaCsv)
      .join(";"),
  );
  const csv = "﻿" + [cab.map(celulaCsv).join(";"), ...linhas].join("\r\n") + "\r\n";
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `aquamania-ingressos-${mes || "todos"}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------------------------------------------------------------------------
// Formulário (cadastro e edição)
// ---------------------------------------------------------------------------
function CamposRegistro({
  valores,
  erros,
  onChange,
  prefixo,
  autoFocus,
}: {
  valores: DadosForm;
  erros: ErrosCampos;
  onChange: (campo: keyof DadosForm, valor: string) => void;
  prefixo: string;
  autoFocus?: boolean;
}) {
  const campo = (
    nome: keyof DadosForm,
    rotulo: string,
    props: React.InputHTMLAttributes<HTMLInputElement>,
    classe = "",
  ) => (
    <label className={`ctl-field ${classe}`} htmlFor={`${prefixo}-${nome}`}>
      <span className="ctl-label">{rotulo}</span>
      <input
        id={`${prefixo}-${nome}`}
        className={`ctl-input${erros[nome] ? " ctl-input-erro" : ""}`}
        value={valores[nome]}
        onChange={(e) => onChange(nome, e.target.value)}
        aria-invalid={Boolean(erros[nome])}
        {...props}
      />
      {erros[nome] && <span className="ctl-field-erro">{erros[nome]}</span>}
    </label>
  );

  return (
    <div className="ctl-form-grid">
      {campo(
        "numero_reserva",
        "Nº reserva *",
        { type: "text", required: true, maxLength: 60, autoComplete: "off", autoFocus },
        "ctl-col-reserva",
      )}
      {campo("check_in", "Check-in *", { type: "date", required: true })}
      {campo("check_out", "Check-out *", {
        type: "date",
        required: true,
        min: valores.check_in || undefined,
      })}
      {campo("adultos", "Adultos *", { type: "number", required: true, min: 1, max: 99, inputMode: "numeric" }, "ctl-col-num")}
      {campo("criancas", "Crianças", { type: "number", min: 0, max: 99, inputMode: "numeric" }, "ctl-col-num")}
      {campo("quantidade_ingressos", "Ingressos", { type: "number", min: 1, max: 99, inputMode: "numeric" }, "ctl-col-num")}
      {campo("observacoes", "Observações", { type: "text", maxLength: 1000 }, "ctl-col-obs")}
    </div>
  );
}

function useFormRegistro(inicial: DadosForm) {
  const [valores, setValores] = useState<DadosForm>(inicial);
  const [erros, setErros] = useState<ErrosCampos>({});
  const onChange = useCallback((campo: keyof DadosForm, valor: string) => {
    setValores((v) => ({ ...v, [campo]: valor }));
    setErros((e) => (e[campo] ? { ...e, [campo]: undefined } : e));
  }, []);
  return { valores, setValores, erros, setErros, onChange };
}

// ---------------------------------------------------------------------------
// Modal simples (estilo shadcn Dialog)
// ---------------------------------------------------------------------------
function Modal({
  titulo,
  children,
  onFechar,
}: {
  titulo: string;
  children: React.ReactNode;
  onFechar: () => void;
}) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onFechar();
    document.addEventListener("keydown", esc);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = overflow;
    };
  }, [onFechar]);

  return (
    <div className="ctl-overlay" onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
      <div className="ctl-dialog" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="ctl-dialog-head">
          <h2 className="ctl-h2">{titulo}</h2>
          <button type="button" className="ctl-btn ctl-btn-ghost ctl-btn-icon" onClick={onFechar} aria-label="Fechar">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ModalEditar({
  registro,
  onFechar,
  onSalvo,
}: {
  registro: Registro;
  onFechar: () => void;
  onSalvo: () => void;
}) {
  const f = useFormRegistro(registroParaForm(registro));
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const v = validar(f.valores);
    if (!v.ok) {
      f.setErros(v.erros);
      setMensagem("Confira os campos destacados.");
      return;
    }
    setSalvando(true);
    setMensagem(null);
    const r: Resultado = await atualizarRegistro(registro.id, f.valores).catch(() => ({
      ok: false as const,
      mensagem: "Falha de conexão. Tente novamente.",
    }));
    setSalvando(false);
    if (tratarAcesso(r)) return;
    if (!r.ok) {
      setMensagem("mensagem" in r ? r.mensagem : "Erro.");
      if ("erros" in r && r.erros) f.setErros(r.erros);
      return;
    }
    onSalvo();
  }

  return (
    <Modal titulo={`Editar reserva ${registro.numero_reserva}`} onFechar={onFechar}>
      <form onSubmit={salvar} noValidate>
        {mensagem && (
          <div className="ctl-alert ctl-alert-erro" role="alert">
            {mensagem}
          </div>
        )}
        <CamposRegistro valores={f.valores} erros={f.erros} onChange={f.onChange} prefixo="editar" autoFocus />
        <p className="ctl-muted ctl-small">
          Data de entrega: {formatarEntregaComHora(registro.created_at)} (não editável)
        </p>
        <div className="ctl-dialog-actions">
          <button type="button" className="ctl-btn ctl-btn-outline" onClick={onFechar}>
            Cancelar
          </button>
          <button type="submit" className="ctl-btn ctl-btn-primary" disabled={salvando}>
            {salvando ? "Salvando…" : "Salvar alterações"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ModalApagar({
  registro,
  onFechar,
  onApagado,
}: {
  registro: Registro;
  onFechar: () => void;
  onApagado: () => void;
}) {
  const [apagando, setApagando] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);

  async function confirmar() {
    setApagando(true);
    setMensagem(null);
    const r: Resultado = await apagarRegistro(registro.id).catch(() => ({
      ok: false as const,
      mensagem: "Falha de conexão. Tente novamente.",
    }));
    setApagando(false);
    if (tratarAcesso(r)) return;
    if (!r.ok) {
      setMensagem("mensagem" in r ? r.mensagem : "Erro.");
      return;
    }
    onApagado();
  }

  return (
    <Modal titulo="Apagar registro?" onFechar={onFechar}>
      {mensagem && (
        <div className="ctl-alert ctl-alert-erro" role="alert">
          {mensagem}
        </div>
      )}
      <p className="ctl-text">
        O registro da reserva <strong>{registro.numero_reserva}</strong> ({registro.quantidade_ingressos}{" "}
        {registro.quantidade_ingressos === 1 ? "ingresso" : "ingressos"}, entregue em{" "}
        {formatarEntrega(registro.created_at)}) será apagado. Esta ação não pode ser desfeita.
      </p>
      <div className="ctl-dialog-actions">
        <button type="button" className="ctl-btn ctl-btn-outline" onClick={onFechar} autoFocus>
          Cancelar
        </button>
        <button type="button" className="ctl-btn ctl-btn-destructive" onClick={confirmar} disabled={apagando}>
          {apagando ? "Apagando…" : "Apagar"}
        </button>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Painel principal
// ---------------------------------------------------------------------------
export default function Painel({ mesAtual }: { mesAtual: string }) {
  const meses = useMemo(() => ultimosMeses(mesAtual, 24), [mesAtual]);

  const [mes, setMes] = useState("");
  const [busca, setBusca] = useState("");
  const [buscaAplicada, setBuscaAplicada] = useState("");

  const [registros, setRegistros] = useState<Registro[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState<string | null>(null);

  const novo = useFormRegistro(FORM_VAZIO);
  const [msgNovo, setMsgNovo] = useState<{ tipo: "erro" | "ok"; texto: string } | null>(null);
  const [salvandoNovo, setSalvandoNovo] = useState(false);
  const refReserva = useRef<HTMLDivElement>(null);

  const [editando, setEditando] = useState<Registro | null>(null);
  const [apagando, setApagando] = useState<Registro | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // Busca com pequeno atraso enquanto digita.
  useEffect(() => {
    const t = setTimeout(() => setBuscaAplicada(busca.trim()), 300);
    return () => clearTimeout(t);
  }, [busca]);

  const pedido = useRef(0);
  const carregar = useCallback(async () => {
    const meu = ++pedido.current;
    setCarregando(true);
    const r = await listarRegistros({ mes, busca: buscaAplicada }).catch(() => ({
      ok: false as const,
      mensagem: "Falha de conexão ao carregar os registros.",
    }));
    if (meu !== pedido.current) return; // resposta antiga
    setCarregando(false);
    if (tratarAcesso(r)) return;
    if (!r.ok) {
      setErroLista("mensagem" in r ? r.mensagem : "Erro ao carregar.");
      return;
    }
    setErroLista(null);
    setRegistros(r.registros);
  }, [mes, buscaAplicada]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3500);
    return () => clearTimeout(t);
  }, [aviso]);

  const totalReservas = registros.length;
  const totalIngressos = registros.reduce((s, r) => s + (r.quantidade_ingressos || 0), 0);
  const periodo = mes ? nomeMes(mes) : "Todos os meses";

  async function salvarNovo(e: React.FormEvent) {
    e.preventDefault();
    const v = validar(novo.valores);
    if (!v.ok) {
      novo.setErros(v.erros);
      setMsgNovo({ tipo: "erro", texto: "Confira os campos destacados." });
      return;
    }
    setSalvandoNovo(true);
    setMsgNovo(null);
    const r: Resultado = await criarRegistro(novo.valores).catch(() => ({
      ok: false as const,
      mensagem: "Falha de conexão. Tente novamente.",
    }));
    setSalvandoNovo(false);
    if (tratarAcesso(r)) return;
    if (!r.ok) {
      setMsgNovo({ tipo: "erro", texto: "mensagem" in r ? r.mensagem : "Erro." });
      if ("erros" in r && r.erros) novo.setErros(r.erros);
      return;
    }
    setMsgNovo({ tipo: "ok", texto: `Ingresso da reserva ${v.dados.numero_reserva} registrado.` });
    novo.setValores(FORM_VAZIO);
    novo.setErros({});
    refReserva.current?.querySelector<HTMLInputElement>("#novo-numero_reserva")?.focus();
    carregar();
  }

  return (
    <>
      {/* Cadastro rápido */}
      <section className="ctl-card" aria-labelledby="ctl-novo-titulo" ref={refReserva}>
        <div className="ctl-card-head">
          <h1 id="ctl-novo-titulo" className="ctl-h2">
            Registrar ingresso entregue
          </h1>
        </div>
        <form onSubmit={salvarNovo} noValidate>
          {msgNovo && (
            <div className={`ctl-alert ${msgNovo.tipo === "ok" ? "ctl-alert-ok" : "ctl-alert-erro"}`} role="status">
              {msgNovo.texto}
            </div>
          )}
          <CamposRegistro valores={novo.valores} erros={novo.erros} onChange={novo.onChange} prefixo="novo" />
          <div className="ctl-form-actions">
            <button
              type="button"
              className="ctl-btn ctl-btn-ghost"
              onClick={() => {
                novo.setValores(FORM_VAZIO);
                novo.setErros({});
                setMsgNovo(null);
              }}
            >
              Limpar
            </button>
            <button type="submit" className="ctl-btn ctl-btn-primary" disabled={salvandoNovo}>
              {salvandoNovo ? "Salvando…" : "Registrar"}
            </button>
          </div>
        </form>
      </section>

      {/* Totais do período filtrado */}
      <section className="ctl-stats" aria-label="Totais do período filtrado">
        <div className="ctl-card ctl-stat">
          <span className="ctl-stat-label">Reservas</span>
          <span className="ctl-stat-value">{carregando && !registros.length ? "–" : totalReservas}</span>
          <span className="ctl-stat-sub">{periodo}</span>
        </div>
        <div className="ctl-card ctl-stat">
          <span className="ctl-stat-label">Ingressos entregues</span>
          <span className="ctl-stat-value">{carregando && !registros.length ? "–" : totalIngressos}</span>
          <span className="ctl-stat-sub">{periodo}</span>
        </div>
      </section>

      {/* Filtros + lista */}
      <section className="ctl-card ctl-card-lista" aria-label="Registros">
        <div className="ctl-toolbar">
          <input
            className="ctl-input ctl-busca"
            type="search"
            placeholder="Buscar nº de reserva…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Buscar por número de reserva"
          />
          <select
            className="ctl-input ctl-select"
            value={mes}
            onChange={(e) => setMes(e.target.value)}
            aria-label="Filtrar por mês de entrega"
          >
            <option value="">Todos os meses</option>
            {meses.map((m) => (
              <option key={m} value={m}>
                {nomeMes(m)}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="ctl-btn ctl-btn-outline ctl-btn-export"
            onClick={() => exportarCsv(registros, mes)}
            disabled={registros.length === 0}
          >
            Exportar CSV
          </button>
        </div>

        {erroLista && (
          <div className="ctl-alert ctl-alert-erro" role="alert">
            {erroLista}
          </div>
        )}

        <div className="ctl-table-wrap" aria-busy={carregando}>
          <table className="ctl-table">
            <thead>
              <tr>
                <th>Nº reserva</th>
                <th>Check-in</th>
                <th>Check-out</th>
                <th className="ctl-num">Adultos</th>
                <th className="ctl-num">Crianças</th>
                <th className="ctl-num">Ingressos</th>
                <th>Data de entrega</th>
                <th>Observações</th>
                <th className="ctl-acoes-th">
                  <span className="ctl-sr">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {registros.map((r) => (
                <tr key={r.id}>
                  <td data-label="Nº reserva" className="ctl-td-reserva">
                    {r.numero_reserva}
                  </td>
                  <td data-label="Check-in">{formatarData(r.check_in)}</td>
                  <td data-label="Check-out">{formatarData(r.check_out)}</td>
                  <td data-label="Adultos" className="ctl-num">
                    {r.adultos}
                  </td>
                  <td data-label="Crianças" className="ctl-num">
                    {r.criancas}
                  </td>
                  <td data-label="Ingressos" className="ctl-num">
                    {r.quantidade_ingressos}
                  </td>
                  <td data-label="Data de entrega" title={formatarEntregaComHora(r.created_at)}>
                    {formatarEntrega(r.created_at)}
                  </td>
                  <td data-label="Observações" className="ctl-td-obs">
                    {r.observacoes || <span className="ctl-muted">—</span>}
                  </td>
                  <td className="ctl-td-acoes">
                    <button type="button" className="ctl-btn ctl-btn-outline ctl-btn-sm" onClick={() => setEditando(r)}>
                      Editar
                    </button>
                    <button
                      type="button"
                      className="ctl-btn ctl-btn-outline-destructive ctl-btn-sm"
                      onClick={() => setApagando(r)}
                    >
                      Apagar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!carregando && !erroLista && registros.length === 0 && (
            <p className="ctl-vazio">
              {buscaAplicada || mes ? "Nenhum registro encontrado com esses filtros." : "Nenhum ingresso registrado ainda."}
            </p>
          )}
          {carregando && registros.length === 0 && <p className="ctl-vazio">Carregando…</p>}
        </div>
      </section>

      {aviso && (
        <div className="ctl-toast" role="status">
          {aviso}
        </div>
      )}

      {editando && (
        <ModalEditar
          registro={editando}
          onFechar={() => setEditando(null)}
          onSalvo={() => {
            setEditando(null);
            setAviso("Registro atualizado.");
            carregar();
          }}
        />
      )}
      {apagando && (
        <ModalApagar
          registro={apagando}
          onFechar={() => setApagando(null)}
          onApagado={() => {
            setApagando(null);
            setAviso("Registro apagado.");
            carregar();
          }}
        />
      )}
    </>
  );
}
