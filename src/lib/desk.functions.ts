import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CATS } from "./desk-categories";

const Input = z.object({
  mode: z.enum(["plan", "suggest", "stuck"]),
  categories: z.array(z.string().max(80)).max(20),
  prompt: z.string().max(2000).optional(),
  notebook: z.array(z.string().max(500)).max(40),
  currentTasks: z.array(z.string().max(200)).max(30).optional(),
});

export const askDesk = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    const { generateChatCompletion, GatewayError } = await import("@lovable.dev/ai-gateway");
    const shapes = {
      plan: `{"blocks":[{"label":"Deep focus","minutes":60,"category":"...","tasks":["..."]}],"note":"one encouraging sentence"} — total about 240 minutes, 4-5 blocks including one 10-15 min break (category "Break"). Labels are 1-3 words, never clock times. Add 2-3 concrete 10-25 min tasks per block, each starting with a verb and using at most 12 words. Keep the note under 15 words.`,
      suggest: `{"topics":[{"category":"...","title":"short micro-topic","why":"one line","checklist":["3 tiny steps"]}]} — 6 topics across the chosen categories, PLUS 2 extra topics with category "Hobby Maxxing" (French, reading, or gaming). Titles: max 6 words. Why: max 10 words. Exactly 3 checklist steps per topic, each max 8 words.`,
      stuck: `{"nudge":"one warm sentence under 15 words","tasks":["3 ultra-small 2-5 minute starter tasks, each max 8 words"]}`,
    };
    const outputLimits = { plan: 1200, suggest: 1400, stuck: 300 } as const;
    const input = `You are a friendly ADHD-aware desk coach for Angelica. Keep things tiny, concrete, dopamine-friendly. "Hobby Maxxing" covers her hobbies: learning French, reading, and gaming (emulator experimenting, cozy games, PS5 Call of Duty).
Chosen focus categories: ${data.categories.join(", ") || "any"}.
Use these exact category names only: ${CATS.map((c) => c.name).join(", ")}, or "Break" for breaks. Keep each block focused on a single category. French, books, reading for pleasure, and gaming belong to "Hobby Maxxing"; Lovable belongs to "Technology", not "Creative" or "Learning Claude". Never invent categories or combine category names.
She is a photographer/videographer. Never suggest anything resembling a "Not for me" item below.
What she's taught you before (her notebook, newest last):
${data.notebook.map((n) => "- " + n).join("\n") || "(nothing yet)"}
${data.currentTasks?.length ? "Current open tasks: " + data.currentTasks.join("; ") : ""}
Today's prompt: ${data.prompt || "(none)"}
Be concise. Return JSON only in this shape, with no markdown, preamble, explanation, or extra keys: ${shapes[data.mode]}`;
    try {
      const res = await generateChatCompletion({
        model: "google/gemini-3.8-flash",
        messages: [{ role: "user", content: input }],
        response_format: { type: "json_object" },
        reasoning: { effort: "low" },
        max_tokens: outputLimits[data.mode],
      });
      const raw = res.choices?.[0]?.message?.content;
      const text = (typeof raw === "string" ? raw : "").replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
      JSON.parse(text);
      return { ok: true as const, json: text };
    } catch (e) {
      console.error(e);
      const msg = e instanceof GatewayError && e.httpStatus === 429 ? "Busy right now — try again in a minute." : e instanceof GatewayError && e.httpStatus === 402 ? "AI credits ran out." : "Couldn't generate that. Try again.";
      return { ok: false as const, error: msg };
    }
  });
