import { extractError, type Provider } from "@/lib/model";
import { buildModelQuiz } from "@/lib/modelQuiz";

const MAX_LENGTH = 8000;

const UNAVAILABLE: Record<Provider, string> = {
  local: "Lokálny model teraz nie je dostupný (počítač s modelom je asi vypnutý). Skús záložku Claude API alebo Python.",
  claude: "Claude API teraz nie je dostupné. Skús to o chvíľu znova alebo použi záložku Python.",
};

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text : "";
  const provider: Provider = body?.provider === "claude" ? "claude" : "local";
  if (!text.trim()) return Response.json({ error: "Vlož chybové hlásenie." }, { status: 400 });
  if (text.length > MAX_LENGTH) {
    return Response.json({ error: `Hlásenie je príliš dlhé, najviac ${MAX_LENGTH} znakov.` }, { status: 413 });
  }

  let extracted;
  try {
    extracted = await extractError(text, provider);
  } catch (e) {
    console.error(e);
    return Response.json({ error: UNAVAILABLE[provider] }, { status: 503 });
  }

  const quiz = extracted && buildModelQuiz(text, extracted);
  if (!quiz) {
    return Response.json(
      { error: "Model v texte nenašiel chybové hlásenie. Skopíruj celý výpis chyby." },
      { status: 422 },
    );
  }
  return Response.json(quiz);
}
