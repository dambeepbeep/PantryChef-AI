import { getSessionUser } from '@/lib/session';
import { generateInput } from '@/lib/recipe/schema';
import { generateRecipe } from '@/lib/recipe/gemini';
import { saveRecipe } from '@/lib/recipe/repository';
export async function POST(request: Request) {
  let user;
  try { user = await getSessionUser(); }
  catch { return Response.json({ error: 'Sign-in service is temporarily unavailable. Please try again.' }, { status: 503 }); }
  if (!user) return Response.json({ error: 'Please sign in to generate a recipe.' }, { status: 401 });
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Please check your ingredients and preferences.' }, { status: 400 }); }
  const parsed = generateInput.safeParse(body);
  if (!parsed.success) return Response.json({ error: 'Add at least one ingredient and check your preferences.' }, { status: 400 });
  try {
    const recipe = await generateRecipe(parsed.data);
    return Response.json(await saveRecipe(user.id, parsed.data, recipe), { status: 201 });
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
    if (code === 'PROVIDER_UNAVAILABLE') return Response.json({ error: 'Recipe service is busy. Please try again shortly.' }, { status: 503 });
    const message = code === 'NOT_CONFIGURED' ? 'Add your Gemini API key and model to the local .env file to start cooking.' : 'We couldn’t create a valid recipe right now. Please try again.';
    return Response.json({ error: message }, { status: code === 'NOT_CONFIGURED' ? 503 : 502 });
  }
}
