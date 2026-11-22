import type { Metadata } from "next";
import { Suspense } from "react";
import { Cabecalho } from "@/components/Cabecalho";
import { Carteira, CarteiraCarregando } from "@/components/Carteira";

export const metadata: Metadata = { title: "Carteira · Cripto Monitor" };

export default function PaginaCarteira() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">
      <Cabecalho />
      <Suspense fallback={<CarteiraCarregando />}>
        <Carteira />
      </Suspense>
    </main>
  );
}
