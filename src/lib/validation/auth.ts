import { z } from 'zod';
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(72).refine(value => new TextEncoder().encode(value).length <= 72, 'Password must be at most 72 bytes.')
});
export const registerSchema = loginSchema.extend({ displayName: z.string().trim().min(1).max(80) });
