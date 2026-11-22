"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Ícones simples em traço (24×24), herdam a cor do texto. */
const ICONES = {
  inicio: "M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5M10 20v-5h4v5",
  carteira: "M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 0 2.5-3H17v3M16 13.5h2",
  especialistas:
    "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3 5.5",
  alertas: "M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Zm4 4h4",
} as const;

const LINKS = [
  { href: "/", rotulo: "Início", icone: ICONES.inicio },
  { href: "/carteira", rotulo: "Carteira", icone: ICONES.carteira },
  { href: "/especialistas", rotulo: "Especialistas", icone: ICONES.especialistas },
  { href: "/alertas", rotulo: "Alertas", icone: ICONES.alertas },
] as const;

/** Menu principal: fixo embaixo no celular, em cima no computador (CSS .menu-principal). */
export function Navegacao() {
  const atual = usePathname();
  return (
    <nav aria-label="Principal" className="menu-principal">
      <ul>
        {LINKS.map((l) => {
          const ativo = atual === l.href;
          return (
            <li key={l.href}>
              <Link href={l.href} aria-current={ativo ? "page" : undefined} className="item-menu">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="22"
                  height="22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={l.icone} />
                </svg>
                {l.rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
