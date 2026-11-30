// Keeps friendship mutual. Online only; changes `data` in place.
//   - friends I have but haven't told: leave a note on their record (data.linked = already told)
//   - players who added me: add them to my list
// Returns the uids that were added because they added me.
import * as cloud from './cloud.js';

export async function reconcile(data) {
  data.linked ??= [];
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
