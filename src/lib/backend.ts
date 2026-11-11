export function usingFirebase() {
  const backend = process.env.NEXT_PUBLIC_APP_BACKEND ?? 'sqlite';
  if (backend !== 'sqlite' && backend !== 'firebase') throw new Error('Invalid application backend configuration.');
  return backend === 'firebase';
}
