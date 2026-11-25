import type { Metadata } from "next";
import { Cabecalho } from "@/components/Cabecalho";
import { FormTrocarSenha } from "@/components/FormTrocarSenha";

export const metadata: Metadata = { title: "Minha conta · Cripto Monitor" };

export default function PaginaConta() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">
      <Cabecalho />
      <section aria-labelledby="titulo-senha" className="card-3d mt-6 max-w-md p-4 sm:p-6">
        <h2 id="titulo-senha" className="text-lg font-bold">
          Trocar senha
        </h2>
        <p className="mt-1 mb-5 text-sm text-texto-suave">
          A senha é só sua: nem as outras pessoas do app nem o administrador conseguem vê-la.
        </p>
        <FormTrocarSenha />
      </section>
    </main>
  );
}
