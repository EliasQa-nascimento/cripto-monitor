"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", rotulo: "Painel" },
  { href: "/carteira", rotulo: "Carteira" },
  { href: "/especialistas", rotulo: "Especialistas" },
  { href: "/alertas", rotulo: "Alertas" },
] as const;

/** Menu principal. A página atual fica marcada (aria-current) e "afundada". */
export function Navegacao() {
  const atual = usePathname();
  return (
    <nav aria-label="Principal">
      <ul className="flex flex-wrap gap-2">
        {LINKS.map((l) => {
          const ativo = atual === l.href;
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={ativo ? "page" : undefined}
                className="aba-3d inline-flex items-center"
              >
                {l.rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
