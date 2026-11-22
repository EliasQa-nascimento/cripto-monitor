import { Suspense } from "react";
import { Navegacao } from "./Navegacao";
import { Saudacao } from "./Saudacao";

/** Cabeçalho das páginas logadas: título, aviso, menu e "Olá, nome" + Sair. */
export function Cabecalho() {
  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold">Cripto Monitor</h1>
          <p className="text-sm text-texto-suave">
            Valores informativos. Não é recomendação de investimento.
          </p>
        </div>
        <Suspense fallback={<div className="h-11 w-40" aria-hidden="true" />}>
          <Saudacao />
        </Suspense>
      </div>
      <Navegacao />
    </header>
  );
}
