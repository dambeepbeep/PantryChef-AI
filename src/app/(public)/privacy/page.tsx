import Link from 'next/link';
export const metadata = { title: 'Privacy | PantryChef AI' };
export default function Privacy() {
  return <main className="canvas prose"><Link href="/" className="wordmark">PantryChef AI</Link><h1 style={{ marginTop: 32 }}>Privacy note</h1><p className="muted">Last updated 26 December 2026</p>
    <p>PantryChef AI is a small student project. We keep only what the app needs, and we don’t sell it or show ads.</p>
    <h2>Who can use it</h2><p>PantryChef AI is only for people aged 18 or older.</p>
    <h2>What we keep</h2><ul><li>Your display name and email address.</li><li>Your password, which Google Firebase looks after. We never see or store it ourselves.</li><li>Your recipes, with the ingredients, diet, allergies and other choices you entered.</li><li>Your favourites, and how many recipes you create each day.</li></ul>
    <h2>Allergies and diet</h2><p>These can say something about your health or beliefs. Entering them is optional. We use them only to create and check your recipes.</p>
    <h2>Who else handles it</h2><ul><li><strong>Google Gemini</strong> receives your ingredients, diet, allergies and recipe choices to write each recipe. We don’t send your name or email. Google may use this text to improve its services, depending on the plan we use, so please don’t type personal details as ingredients.</li><li><strong>Google Firebase</strong> stores your account and recipes, and sends confirmation and password reset emails.</li><li><strong>Vercel</strong> runs the website. <strong>Google Fonts</strong> supplies its lettering. Like most web services, they can see your IP address.</li></ul>
    <p>These companies may process data outside Malaysia.</p>
    <h2>Cookies</h2><p>We use one cookie to keep you signed in for up to 7 days, and a short-lived one to protect sign-in. We don’t use advertising or tracking cookies.</p>
    <h2>Deleting your data</h2><p>Open <Link href="/account">Account</Link> and choose to delete your account. This removes your account, recipes and favourites from our database. Our providers may keep logs or backups for a limited time afterwards.</p>
    <h2>Questions</h2><p>Ask on the <a href="https://github.com/dambeepbeep/PantryChef-AI/issues">project’s GitHub page</a>. It’s public, so don’t include personal details.</p>
  </main>;
}
