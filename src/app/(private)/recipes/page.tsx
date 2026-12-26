import Link from 'next/link';
import { requireUser } from '@/lib/session';
import { listFavourites, listRecipes, type RecipePage } from '@/lib/recipe/repository';
import { RecipeList } from '@/components/recipe/recipe-list';
export const metadata = { title: 'My recipes | PantryChef AI' };
export default async function RecipesPage({ searchParams }: { searchParams: Promise<{ view?: string | string[]; before?: string | string[] }> }) {
  const { view: requested, before } = await searchParams;
  const user = await requireUser();
  const view = requested === 'favourites' ? 'favourites' : 'all';
  const page: RecipePage = view === 'favourites' ? { recipes: await listFavourites(user.id) } : await listRecipes(user.id, typeof before === 'string' ? before : undefined);
  return <><h1>My recipes</h1>
    <nav className="recipe-views" aria-label="Recipe lists"><Link href="/recipes" aria-current={view === 'all' ? 'page' : undefined}>All recipes</Link><Link href="/recipes?view=favourites" aria-current={view === 'favourites' ? 'page' : undefined}>Favourites</Link></nav>
    <RecipeList recipes={page.recipes} view={view} />
    <p className="recipe-paging">{view === 'all' && typeof before === 'string' && <Link href="/recipes">Newest recipes</Link>}{page.older && <Link href={`/recipes?before=${encodeURIComponent(page.older)}`}>Older recipes</Link>}</p></>;
}
