import { getSessionUser } from '@/lib/session';
import { setFavourite } from '@/lib/recipe/repository';
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const unavailable = () => Response.json({ error: 'Favourites are temporarily unavailable. Please try again.' }, { status: 503 });
  let user;
  try { user = await getSessionUser(); } catch { return unavailable(); }
  if (!user) return Response.json({ error: 'Please sign in to save favourites.' }, { status: 401 });
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return Response.json({ error: 'Request not allowed.' }, { status: 403 });
  let body;
  try { body = await request.json(); } catch { body = null; }
  if (typeof body?.favourite !== 'boolean') return Response.json({ error: 'Invalid request.' }, { status: 400 });
  try {
    if (!await setFavourite(user.id, (await params).id, body.favourite)) return Response.json({ error: 'Recipe not found.' }, { status: 404 });
    return Response.json({ favourite: body.favourite });
  } catch { return unavailable(); }
}
