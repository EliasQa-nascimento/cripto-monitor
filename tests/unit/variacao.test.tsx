import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Variacao } from "@/components/Variacao";

afterEach(cleanup);

describe("<Variacao> (F1: cores e setas)", () => {
  it("alta: verde com ▲", () => {
    render(<Variacao rotulo="4h" valor={3.456} />);
    const selo = screen.getByLabelText("Variação em 4h: +3,46%");
    expect(selo.className).toContain("text-alta");
    expect(selo.textContent).toContain("▲");
  });

  it("queda: vermelho com ▼", () => {
    render(<Variacao rotulo="24h" valor={-1.2} />);
    const selo = screen.getByLabelText("Variação em 24h: -1,20%");
    expect(selo.className).toContain("text-queda");
    expect(selo.textContent).toContain("▼");
  });

  it("sem dado: mostra aviso em vez de número", () => {
    render(<Variacao rotulo="4h" valor={null} />);
    expect(screen.getByText("4h: sem dado")).toBeDefined();
  });
});
