import { Suspense } from "react";
import { ListaCotacoes, ListaCotacoesCarregando } from "@/components/ListaCotacoes";
import { Saudacao } from "@/components/Saudacao";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold">Cripto Monitor</h1>
          <p className="text-sm text-texto-suave">
            Valores informativos. Não é recomendação de investimento.
          </p>
        </div>
        <Suspense fallback={<div className="h-11 w-40" aria-hidden="true" />}>
          <Saudacao />
        </Suspense>
      </header>

      <Suspense fallback={<ListaCotacoesCarregando />}>
        <ListaCotacoes />
      </Suspense>
    </main>
  );
}
