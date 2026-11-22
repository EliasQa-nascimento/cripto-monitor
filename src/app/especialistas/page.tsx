import type { Metadata } from "next";
import { Suspense } from "react";
import { Cabecalho } from "@/components/Cabecalho";
import { Especialistas, EspecialistasCarregando } from "@/components/Especialistas";

export const metadata: Metadata = { title: "Especialistas · Cripto Monitor" };

export default function PaginaEspecialistas({ searchParams }: PageProps<"/especialistas">) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">
      <Cabecalho />
      <p className="mt-4 text-sm text-texto-suave">
        Atalhos para os perfis que vocês acompanham e anotações por moeda. O app não puxa posts das
        redes: toque em &quot;Abrir perfil&quot; para ver lá.
      </p>
      {/* searchParams é lido dentro do Suspense (dado do acesso). */}
      <Suspense fallback={<EspecialistasCarregando />}>
        <Especialistas busca={searchParams} />
      </Suspense>
    </main>
  );
}
