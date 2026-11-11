'use client';
export default function PrivateError({ reset }: { reset: () => void }) {
  return <main className="canvas"><h1>Your kitchen is unavailable</h1><p>Please try again in a moment.</p><button onClick={reset}>Try again</button></main>;
}
