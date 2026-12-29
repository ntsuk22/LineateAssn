import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
});

export type Env = z.infer<typeof envSchema>;

/** Stops the application at startup, with a readable message, when a setting is missing or invalid. */
export function validateEnv(values: Record<string, unknown>): Env {
  const result = envSchema.safeParse(values);
  if (!result.success) {
    throw new Error(
      `Invalid environment settings (see .env.example):\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}
