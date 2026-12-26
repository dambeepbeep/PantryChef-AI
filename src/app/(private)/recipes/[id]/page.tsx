import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { getRecipe } from '@/lib/recipe/repository';
import { RecipeDetail } from '@/components/recipe/recipe-detail';
export const metadata = { title: 'Recipe | PantryChef AI' };
export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const recipe = await getRecipe(user.id, (await params).id);
  if (!recipe) notFound();
  return <><Link href="/recipes">Back to my recipes</Link><section className="panel saved-recipe" aria-label="Saved recipe"><RecipeDetail recipe={recipe} /></section></>;
}
