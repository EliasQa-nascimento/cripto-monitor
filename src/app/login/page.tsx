import type { Metadata } from "next";
import { Suspense } from "react";
import { FormLogin } from "@/components/FormLogin";
import { FundoMercado } from "@/components/FundoMercado";

export const metadata: Metadata = { title: "Entrar · Cripto Monitor" };

export default function PaginaLogin() {
  return (
    <main className="relative isolate flex flex-1 flex-col items-center justify-center gap-8 px-4 py-10">
      <FundoMercado />

      <div className="max-w-xl text-center">
        <p className="text-3xl font-bold leading-tight sm:text-5xl">
          Suas criptos em <span className="text-primaria">US$ e R$</span>, num só lugar
        </p>
        <p className="mt-3 text-sm text-texto-suave sm:text-base">
          Cotações, carteira e alertas no Telegram, com acesso só para convidados.
        </p>
      </div>

      <section
        className="card-3d w-full max-w-sm p-6 shadow-2xl backdrop-blur-sm sm:p-8"
        style={{ background: "rgb(30 35 41 / 0.88)" }}
        aria-labelledby="titulo-login"
      >
        <h1 id="titulo-login" className="flex items-center gap-2 text-2xl font-bold">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-primaria text-sm font-black text-fundo"
          >
            CM
          </span>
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
