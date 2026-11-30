// Called from the game list: upload my stats in the background when they changed since the last upload.
import { load, save } from './store.js';
import { localStats } from './local.js';
import * as cloud from './cloud.js';

export async function publishInBackground() {
  const data = load();
  if (!data.code || !cloud.configured() || !navigator.onLine) return;
  const stats = await localStats();
  const snapshot = JSON.stringify(stats);
  if (snapshot === data.publishedStats) return;
  try {
    await cloud.publish(data.code, data.name, stats);
    save({ ...load(), publishedStats: snapshot });
  } catch {}
}
