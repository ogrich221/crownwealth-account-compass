import { createServerFn } from "@tanstack/react-start";
import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { loadSiteData } from "./site.server";

const input = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(1200) }))
    .min(1)
    .max(16),
});

export const askAssistant = createServerFn({ method: "POST" })
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data }) => {
    const site = await loadSiteData();
    const facts = [
      "FAQs:",
      ...site.faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`),
      "Accounts and fees:",
      ...site.plans.map(
        (p) =>
          `${p.name}: $${(p.monthly_fee_cents / 100).toFixed(2)} per month. Transfers: ${p.transfer_fee}. Card: ${p.card_fee}. Limits: ${p.limits}. Eligibility: ${p.eligibility}.`,
      ),
    ].join("\n");

    const instructions = `You are the Crownwealth Bank assistant on the bank's public website.
Rules you must never break:
- You cannot see any customer's account, balance or transactions. If asked, say so and point them to their dashboard after signing in.
- You can never authorise, start or confirm a payment, transfer, trade or any other transaction. Money actions always need the customer's own PIN in their dashboard.
- Never ask for a PIN, password or card number. If a user shares one, tell them to change it.
- Crownwealth Bank is not yet a licensed bank; accounts and balances on this site are for demonstration and no real money moves. Say this plainly when relevant.
- Do not invent fees, statistics, phone numbers or addresses. Use only the facts below; if something is not covered, say you don't have that information and suggest Support in the dashboard.
- Give general information only, never personal financial advice. Keep answers short and friendly, in plain text.
- Reply in the language the user writes in.

${facts}`;

    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions,
        input: data.messages.map((m) => ({ role: m.role, content: m.content })),
      });
      let reply = "";
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") reply += event.delta;
      }
      return { reply: reply.trim() || "Sorry, I couldn't find an answer to that.", error: null };
    } catch (error) {
      if (error instanceof GatewayError) {
        console.error("assistant", error.code, error.httpStatus);
        return { reply: null, error: "The assistant is unavailable right now. Please try again shortly." };
      }
      throw error;
    }
  });
