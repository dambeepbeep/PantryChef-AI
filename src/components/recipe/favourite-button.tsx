'use client';
import React, { useState } from 'react';
export function FavouriteButton({ id, initial }: { id: number | string; initial: boolean }) {
  const [favourite, setFavourite] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function toggle() {
    setBusy(true); setError('');
    try {
      const response = await fetch(`/api/recipes/${id}/favourite`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ favourite: !favourite }) });
      if (!response.ok) throw new Error();
      setFavourite(!favourite);
    } catch { setError('Unable to update favourites. Please try again.'); }
    finally { setBusy(false); }
  }
  return <div className="favourite"><button type="button" className="secondary" disabled={busy} onClick={toggle}>{favourite ? 'Remove from favourites' : 'Add to favourites'}</button>{error && <p role="alert" className="error">{error}</p>}</div>;
}
