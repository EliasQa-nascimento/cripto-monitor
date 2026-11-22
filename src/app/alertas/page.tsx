import type { Metadata } from "next";
import { Suspense } from "react";
import { Alertas, AlertasCarregando } from "@/components/Alertas";
import { Cabecalho } from "@/components/Cabecalho";

export const metadata: Metadata = { title: "Alertas · Cripto Monitor" };

export default function PaginaAlertas() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">
      <Cabecalho />
      <Suspense fallback={<AlertasCarregando />}>
        <Alertas />
      </Suspense>
    </main>
  );
}
