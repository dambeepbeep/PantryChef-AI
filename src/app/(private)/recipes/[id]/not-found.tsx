import Link from 'next/link';
export default function RecipeNotFound() { return <><h1>Recipe not found</h1><p>It may have been removed, or it belongs to another account.</p><Link href="/recipes">Back to my recipes</Link></>; }
