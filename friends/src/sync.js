// Called from the game list: upload my stats in the background when they changed since the last upload,
// and pick up friends who added me (so their podiums show me and mine show them).
import { load, save } from './store.js';
import { localStats } from './local.js';
import { reconcile } from './friendship.js';
import * as cloud from './cloud.js';

export async function publishInBackground() {
  const data = load();
  if (!data.code || !cloud.configured() || !navigator.onLine) return;
  try {
    const stats = await localStats();
    const snapshot = JSON.stringify(stats);
    if (snapshot !== data.publishedStats) {
      await cloud.publish(data.code, data.name, stats);
      data.publishedStats = snapshot;
    }
    const added = await reconcile(data);
    if (added.length) for (const p of await cloud.fetchPlayers(added)) data.players[p.uid] = p;
    save(data);
  } catch {}
}
