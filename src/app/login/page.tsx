import type { Metadata } from "next";
import { Suspense } from "react";
import { FormLogin } from "@/components/FormLogin";

export const metadata: Metadata = { title: "Entrar · Cripto Monitor" };

export default function PaginaLogin() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <section className="card-3d w-full max-w-sm p-6 sm:p-8" aria-labelledby="titulo-login">
        <h1 id="titulo-login" className="text-2xl font-bold">
          Cripto Monitor
        </h1>
        <p className="mt-1 mb-6 text-sm text-texto-suave">Entre com o seu e-mail e senha.</p>

        {/* useSearchParams (lê ?proximo=) precisa de Suspense. */}
        <Suspense fallback={<div className="h-64" aria-busy="true" />}>
          <FormLogin />
        </Suspense>
      </section>
    </main>
  );
}
