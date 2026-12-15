import Anthropic from "@anthropic-ai/sdk";
import { EXTRACTED_SCHEMA, parseExtracted, type Extracted } from "./modelQuiz.ts";

export type Provider = "local" | "claude";

const MODEL_URL = process.env.MODEL_URL ?? "http://localhost:11434";
const MODEL_NAME = process.env.MODEL_NAME ?? "qwen3:4b";
const MODEL_KEY = process.env.MODEL_KEY;
const CLAUDE_MODEL = process.env.CLAUDE_MODEL ?? "claude-haiku-5-5";

export const PROMPT = `You read an error message or stack trace from any programming language and extract facts from it.
Copy errorType, message, file and code exactly as they are written in the text.
- language: the programming language
- errorType: the name of the error or exception, for example TypeError or NullPointerException
- message: the text that describes the error, without the error type
- file, line: where in the user's own code the error happened, not in library or runtime code; empty string and 0 if the text does not show it.
  The innermost call is the place: in Python tracebacks it is the last File line, in Java, JavaScript, C# and Go stack traces it is the first line with the user's file
- code: the source code line shown in the text at that place; empty string if the text does not show it
- token: the one identifier from code that the message names as the problem; empty string if there is none
- meaning: one short sentence that explains what this error type means in general
- wrongMeanings: three short sentences, each describing a clearly different kind of error (for example a missing variable, division by zero, a missing file), so that only meaning is correct
- cause: one sentence that explains why the error happened in this concrete code, using the names and values from the text
- wrongCauses: three sentences with explanations that are clearly wrong for this code
- fix: one sentence that says how to fix this concrete code
- wrongFixes: three sentences with changes that sound reasonable but would not fix this error
Every wrong option must be clearly false, never a different wording of the correct one.
Write meaning, cause, fix and all wrong options in correct, simple Slovak (not Czech), addressing the student with "ty".
If the text is not an error message, return an empty errorType.`;

async function askLocal(input: string): Promise<string> {
  const res = await fetch(`${MODEL_URL}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(MODEL_KEY ? { Authorization: `Bearer ${MODEL_KEY}` } : {}),
    },
    body: JSON.stringify({
      model: MODEL_NAME,
      stream: false,
      think: false,
      keep_alive: "30m",
      format: EXTRACTED_SCHEMA,
      options: { temperature: 0 },
      messages: [
        { role: "system", content: PROMPT },
        { role: "user", content: input },
      ],
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) throw new Error(`Lokálny model vrátil ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.message.content;
}

async function askClaude(input: string): Promise<string> {
  const client = new Anthropic();
  const response = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 4000,
    thinking: { type: "disabled" },
    system: PROMPT,
    output_config: { format: { type: "json_schema", schema: EXTRACTED_SCHEMA } },
    messages: [{ role: "user", content: input }],
  });
  const block = response.content.find((b) => b.type === "text");
  if (!block) throw new Error(`Claude neodpovedal textom (${response.stop_reason}).`);
  return block.text;
}

export async function extractError(input: string, provider: Provider): Promise<Extracted | null> {
  const content = provider === "claude" ? await askClaude(input) : await askLocal(input);
  try {
    return parseExtracted(JSON.parse(content));
  } catch {
    return null;
  }
}
