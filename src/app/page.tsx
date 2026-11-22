import { Suspense } from "react";
import { ListaCotacoes, ListaCotacoesCarregando } from "@/components/ListaCotacoes";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold">Cripto Monitor</h1>
        <p className="text-sm text-texto-suave">
          Valores informativos. Não é recomendação de investimento.
        </p>
      </header>

      <Suspense fallback={<ListaCotacoesCarregando />}>
        <ListaCotacoes />
      </Suspense>
    </main>
  );
}
