import { MOEDAS } from "@/lib/moedas";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <h1 className="text-3xl font-bold">Cripto Monitor</h1>
      <p className="mt-2 text-texto-suave">
        Valores informativos. Não é recomendação de investimento.
      </p>

      <section className="card-3d mt-6 p-4">
        <h2 className="text-lg font-semibold">Moedas monitoradas</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {MOEDAS.map((m) => (
            <li key={m.simbolo} className="rounded-lg px-3 py-1 font-mono" style={{ boxShadow: "var(--sombra-1)" }}>
              {m.simbolo}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
