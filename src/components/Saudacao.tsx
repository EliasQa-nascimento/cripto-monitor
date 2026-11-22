import Link from "next/link";
import { sair } from "@/app/login/acoes";
import { obterUsuario } from "@/lib/auth";

/** "Olá, Elias" (leva para Minha conta) + botão Sair. Lê a sessão: fica dentro de <Suspense>. */
export async function Saudacao() {
  const usuario = await obterUsuario();
  return (
    <div className="flex items-center gap-3 text-sm">
      <Link
        href="/conta"
        className="rounded-md underline-offset-4 hover:underline"
        aria-label={`Minha conta (${usuario.nome})`}
      >
        Olá, <strong data-testid="nome-usuario">{usuario.nome}</strong>
      </Link>
      <form action={sair}>
        <button type="submit" className="aba-3d">
          Sair
        </button>
      </form>
    </div>
  );
}
