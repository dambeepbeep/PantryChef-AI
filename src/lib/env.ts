import "server-only";
import { z, type SafeParseReturnType } from "zod";

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1),
  GEMINI_API_KEY: z.string().min(1),
  GEMINI_MODEL: z.string().min(1),
  SESSION_SECRET: z.string().min(32)
});

type ServerEnv = z.infer<typeof serverEnvSchema>;
type ServerEnvInput = z.input<typeof serverEnvSchema>;

/** Server-only environment validation. Never import this module from a client component. */
export function validateServerEnv(
  env: Record<string, string | undefined>
): SafeParseReturnType<ServerEnvInput, ServerEnv> {
  return serverEnvSchema.safeParse(env);
}
