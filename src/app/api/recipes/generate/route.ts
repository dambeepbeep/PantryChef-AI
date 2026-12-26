import { getSessionUser } from '@/lib/session';
import { generateInput } from '@/lib/recipe/schema';
import { generateRecipe } from '@/lib/recipe/gemini';
import { describeChecks, findInputConflicts } from '@/lib/recipe/safety';
import { dailyLimit, reserveRecipe } from '@/lib/recipe/daily-limit';
import { saveRecipe } from '@/lib/recipe/repository';
export async function POST(request: Request) {
  let user;
  try { user = await getSessionUser(); }
  catch { return Response.json({ error: 'Sign-in service is temporarily unavailable. Please try again.' }, { status: 503 }); }
  if (!user) return Response.json({ error: 'Please sign in to generate a recipe.' }, { status: 401 });
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  if (!user.emailVerified) return Response.json({ error: 'Please confirm your email before creating a recipe. Refresh the page if you already have.' }, { status: 403 });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Please check your ingredients and preferences.' }, { status: 400 }); }
  const parsed = generateInput.safeParse(body);
  if (!parsed.success) return Response.json({ error: 'Add at least one ingredient and check your preferences.' }, { status: 400 });
  const clashes = findInputConflicts(parsed.data);
  if (clashes.length) {
    const details = clashes.map(({ found, rule }) => rule === parsed.data.diet ? `“${found}” isn’t ${rule}` : `“${found}” clashes with your ${rule} allergy`).join('; ');
    return Response.json({ error: `Check your ingredients: ${details}. Remove it or change your preferences.` }, { status: 400 });
  }
  let reservation;
  try { reservation = await reserveRecipe(user.id); }
  catch { return Response.json({ error: 'Recipe service is temporarily unavailable. Please try again.' }, { status: 503 }); }
  if ('reached' in reservation) {
    const error = reservation.reached === 'app' ? 'PantryChef has made all its recipes for today. Please come back tomorrow.' : `You’ve used today’s ${dailyLimit()} recipes. Come back tomorrow for more.`;
    return Response.json({ error }, { status: 429 });
  }
  try {
    const recipe = await generateRecipe(parsed.data);
    const saved = await saveRecipe(user.id, parsed.data, recipe);
    return Response.json({ ...saved, safety: describeChecks(parsed.data) }, { status: 201 });
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
    // The cook got nothing through no fault of theirs, so it does not count towards the limit.
    if (code === 'PROVIDER_UNAVAILABLE' || code === 'NOT_CONFIGURED') await reservation.release().catch(() => {});
    if (code === 'UNSAFE_RECIPE') return Response.json({ error: 'We couldn’t make a recipe that safely fits your diet and allergies. Try different ingredients.' }, { status: 422 });
    if (code === 'PROVIDER_UNAVAILABLE') return Response.json({ error: 'Recipe service is busy. Please try again shortly.' }, { status: 503 });
    const message = code === 'NOT_CONFIGURED' ? 'Add your Gemini API key and model to the local .env file to start cooking.' : 'We couldn’t create a valid recipe right now. Please try again.';
    return Response.json({ error: message }, { status: code === 'NOT_CONFIGURED' ? 503 : 502 });
  }
}
