import { Suspense } from "react";
import { Navegacao } from "./Navegacao";
import { Saudacao } from "./Saudacao";

/** Cabeçalho das páginas logadas: marca, "Olá, nome" + Sair, aviso e menu. */
export function Cabecalho() {
  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-primaria text-sm font-black text-fundo"
          >
            CM
          </span>
          <h1 className="text-xl font-bold">Cripto Monitor</h1>
        </div>
        <Suspense fallback={<div className="h-10 w-40" aria-hidden="true" />}>
          <Saudacao />
        </Suspense>
      </div>
      <Navegacao />
      <p className="text-xs text-texto-suave">
        Valores informativos. Não é recomendação de investimento.
      </p>
    </header>
  );
}
