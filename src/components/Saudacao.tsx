import { sair } from "@/app/login/acoes";
import { obterUsuario } from "@/lib/auth";

/** "Olá, Elias" + botão Sair. Lê a sessão: fica dentro de <Suspense>. */
export async function Saudacao() {
  const usuario = await obterUsuario();
  return (
    <div className="flex items-center gap-3 text-sm">
      <span>
        Olá, <strong data-testid="nome-usuario">{usuario.nome}</strong>
      </span>
      <form action={sair}>
        <button type="submit" className="aba-3d">
          Sair
        </button>
      </form>
    </div>
  );
}
