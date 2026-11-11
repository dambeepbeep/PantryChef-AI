import 'server-only';
import { compare, hash } from 'bcryptjs';
import { prisma } from '@/lib/db';
import { loginSchema, registerSchema } from '@/lib/validation/auth';
const publicFields = { id: true, email: true, displayName: true, language: true } as const;
export async function registerUser(input: unknown) {
  const { password, ...data } = registerSchema.parse(input);
  return prisma.user.create({ data: { ...data, passwordHash: await hash(password, 12) }, select: publicFields });
}
export async function verifyCredentials(email: string, password: string) {
  const parsed = loginSchema.safeParse({ email, password });
  if (!parsed.success) return null;
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  // A real bcrypt comparison also runs for unknown accounts.
  const fallback = '$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW';
  const valid = await compare(password, user?.passwordHash ?? fallback);
  if (!user || !valid) return null;
  return { id: user.id, email: user.email, displayName: user.displayName, language: user.language };
}
