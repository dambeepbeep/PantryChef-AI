import { describe, expect, it } from "vitest";

import { validateServerEnv } from "@/lib/env";

describe("validateServerEnv", () => {
  it("requires server-only Gemini and session environment variables", () => {
    expect(validateServerEnv({})).toMatchObject({ success: false });
  });
});
