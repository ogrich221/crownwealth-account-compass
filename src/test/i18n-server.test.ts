import { beforeEach, describe, expect, it, vi } from "vitest";

const gateway = vi.hoisted(() => ({ streamResponse: vi.fn() }));
const store = vi.hoisted(() => ({
  rows: [{ source: "Login", text: "Connexion" }],
  upsert: vi.fn(async () => ({ error: null })),
}));

vi.mock("@lovable.dev/ai-gateway", () => ({ GatewayError: class GatewayError extends Error {}, streamResponse: gateway.streamResponse }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => ({
      select: () => ({ eq: () => ({ limit: async () => ({ data: store.rows, error: null }) }) }),
      upsert: store.upsert,
    }),
  },
}));

import { fillTranslations, readDictionary } from "@/lib/i18n.server";

async function* reply(translations: string[]) {
  yield { type: "response.output_text.delta", delta: JSON.stringify({ translations }) };
}

describe("website translations", () => {
  beforeEach(() => {
    gateway.streamResponse.mockReset();
    store.upsert.mockClear();
  });

  it("gives visitors saved translations without ever calling the paid translation service", async () => {
    const dict = await readDictionary("fr", ["Login", "Open an account"]);
    expect(dict).toEqual({ Login: "Connexion" });
    expect(gateway.streamResponse).not.toHaveBeenCalled();
    expect(store.upsert).not.toHaveBeenCalled();
  });

  it("translates only the missing texts on the signed-in path and saves them", async () => {
    gateway.streamResponse.mockResolvedValue(reply(["Ouvrir un compte"]));
    expect(await fillTranslations("fr", ["Login", "Open an account"])).toBe(1);
    expect(gateway.streamResponse).toHaveBeenCalledTimes(1);
    expect(store.upsert).toHaveBeenCalledWith(
      [{ lang: "fr", source: "Open an account", text: "Ouvrir un compte" }],
      expect.anything(),
    );
  });

  it("makes no paid call when nothing is missing", async () => {
    expect(await fillTranslations("fr", ["Login"])).toBe(0);
    expect(gateway.streamResponse).not.toHaveBeenCalled();
  });
});
