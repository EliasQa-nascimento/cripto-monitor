import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { decidirRedirecionamento } from "@/lib/rotas";
import { configSupabase } from "@/lib/supabase/config";

/**
 * Roda antes de cada página: renova a sessão do Supabase (cookies) e manda
 * para /login quem não estiver logado (F3). É a 1ª trava; a 2ª fica em
 * src/lib/auth.ts, conferida de novo no servidor antes de mostrar dados.
 */
export async function proxy(request: NextRequest) {
  const { url, chave } = configSupabase();
  let resposta = NextResponse.next({ request });

  const supabase = createServerClient(url, chave, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista, cabecalhos) => {
        for (const { name, value } of lista) request.cookies.set(name, value);
        resposta = NextResponse.next({ request });
        for (const { name, value, options } of lista) resposta.cookies.set(name, value, options);
        // Impede que uma CDN guarde a resposta com o cookie de outra pessoa.
        for (const [k, v] of Object.entries(cabecalhos ?? {})) resposta.headers.set(k, v);
      },
    },
  });

  // getClaims valida a assinatura do token (não confia cegamente no cookie).
  const { data } = await supabase.auth.getClaims();
  const logado = Boolean(data?.claims?.sub);

  const destino = decidirRedirecionamento(
    request.nextUrl.pathname,
    request.nextUrl.search,
    logado,
  );
  if (destino) {
    const redirecionar = NextResponse.redirect(new URL(destino, request.url));
    // Leva junto os cookies renovados, senão a sessão se perde no redirecionamento.
    for (const c of resposta.cookies.getAll()) redirecionar.cookies.set(c);
    return redirecionar;
  }
  return resposta;
}

export const config = {
  // Não roda em arquivos estáticos, imagens e ícones.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
