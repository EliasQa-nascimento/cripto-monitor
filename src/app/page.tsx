import { Suspense } from "react";
import { Cabecalho } from "@/components/Cabecalho";
import { ListaCotacoes, ListaCotacoesCarregando } from "@/components/ListaCotacoes";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">
      <Cabecalho />
      <Suspense fallback={<ListaCotacoesCarregando />}>
        <ListaCotacoes />
      </Suspense>
    </main>
  );
}
