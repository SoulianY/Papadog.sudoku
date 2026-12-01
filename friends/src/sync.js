// Called from the game list: in the background, claim my friend code on the first visit, upload my
// stats when they changed, and pick up the admin and friends who added me (so podiums show them).
import { load, save } from './store.js';
import { exchange } from './friendship.js';
import * as cloud from './cloud.js';

export async function publishInBackground() {
  const data = load();
  if (!cloud.configured() || !navigator.onLine) return;
  try {
    const before = new Set(data.friends);
    await exchange(data);
    const added = data.friends.filter((uid) => !before.has(uid));
    if (added.length) for (const p of await cloud.fetchPlayers(added)) data.players[p.uid] = p;
    save(data);
  } catch {}
}
