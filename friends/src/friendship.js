// One online round trip for my friend data. Changes `data` in place; the caller saves it.
//   - upload my stats when they changed (the first time, claim a friend code with them; if my record
//     was deleted, start over: new code, no friends)
//   - the admin is everyone's friend: add the admin if I haven't yet
//   - keep friendship mutual: leave a note on friends I added (data.linked = already told),
//     and add players who left a note on me
// Returns the uids added because they added me.
import { localStats } from './local.js';
import * as cloud from './cloud.js';
import { ADMIN_CODE } from './store.js';

export async function exchange(data) {
  const stats = await localStats();
  const snapshot = JSON.stringify(stats);
  const code = await cloud.myCode();
  if (!code) {
    if (data.code) {
      Object.assign(data, { friends: [], players: {}, linked: [] });
      delete data.adminUid;
    }
    data.code = await cloud.register(data.name, stats);
  } else {
    data.code = code;
    if (snapshot !== data.publishedStats) await cloud.publish(code, data.name, stats);
  }
  data.publishedStats = snapshot;

  data.linked ??= [];
  if (!data.adminUid && data.code !== ADMIN_CODE) {
    const admin = await cloud.findByCode(ADMIN_CODE);
    if (admin) {
      if (!data.friends.includes(admin.uid)) data.friends.push(admin.uid);
      data.players[admin.uid] = admin;
      data.adminUid = admin.uid;
    }
  }
  for (const uid of data.friends) {
    if (data.linked.includes(uid)) continue;
    await cloud.follow(uid);
    data.linked.push(uid);
  }
  const added = [];
  for (const uid of await cloud.followers()) {
    if (data.friends.includes(uid)) continue;
    data.friends.push(uid);
    data.linked.push(uid);
    added.push(uid);
  }
  return added;
}
