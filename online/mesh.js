// Devices talk to each other directly over WebRTC data channels, no library. Offers and answers go
// through Firestore (lobby.js), each written once with all ICE candidates in it (no trickle).
// A message with an `id` is flooded: whoever sees it first passes it on to every other link, so two
// devices that cannot reach each other still hear each other through a third. Messages without an
// id (catch-up) go to one link only.
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }];
const GATHER_MS = 3000;

async function gathered(pc) {
  if (pc.iceGatheringState === 'complete') return;
  await new Promise((done) => {
    const t = setTimeout(done, GATHER_MS);
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState === 'complete') { clearTimeout(t); done(); }
    });
  });
}

export class Mesh {
  // signal: { offer(to, sdp) → attempt n, answer(from, sdp, n) }. onMessage(msg, fromUid),
  // onOpen(uid) when a link opens, onDrop(uid) when an open link is lost.
  constructor({ signal, onMessage, onOpen, onDrop }) {
    Object.assign(this, { signal, onMessage, onOpen, onDrop });
    this.links = new Map(); // uid → { pc, dc, n, open }
    this.seen = new Set();
    this.answered = new Set(); // `${from}:${n}` offers already answered
  }

  linked = () => [...this.links].filter(([, l]) => l.open).map(([u]) => u);

  #wire(uid, pc, dc, n) {
    const old = this.links.get(uid);
    if (old && old.pc !== pc) old.pc.close();
    const link = { pc, dc, n, open: false };
    this.links.set(uid, link);
    const lost = () => {
      if (this.links.get(uid) !== link || !link.open) return;
      link.open = false;
      this.onDrop(uid);
    };
    dc.onopen = () => { link.open = true; this.onOpen(uid); };
    dc.onclose = lost;
    dc.onmessage = (e) => this.#receive(JSON.parse(e.data), uid);
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') lost();
      // 'disconnected' can come back by itself; give it a few seconds.
      if (pc.connectionState === 'disconnected') setTimeout(() => pc.connectionState === 'disconnected' && lost(), 4000);
    };
    return link;
  }

  // Offer a link to uid (again). The link object waits for the answer, however late it comes.
  async call(uid) {
    const pc = new RTCPeerConnection({ iceServers: ICE });
    const dc = pc.createDataChannel('oi');
    const link = this.#wire(uid, pc, dc, 0);
    await pc.setLocalDescription(await pc.createOffer());
    await gathered(pc);
    if (this.links.get(uid) !== link) return;
    link.n = await this.signal.offer(uid, pc.localDescription.sdp);
  }

  // A signal document I am part of changed.
  async onSignal(doc, me) {
    if (doc.to === me && doc.answer == null && !this.answered.has(`${doc.from}:${doc.n}`)) {
      this.answered.add(`${doc.from}:${doc.n}`);
      const pc = new RTCPeerConnection({ iceServers: ICE });
      pc.ondatachannel = (e) => this.#wire(doc.from, pc, e.channel, doc.n);
      setTimeout(() => pc.connectionState !== 'connected' && !pc.sctp?.transport && pc.close(), 30000); // nobody came
      await pc.setRemoteDescription({ type: 'offer', sdp: doc.offer });
      await pc.setLocalDescription(await pc.createAnswer());
      await gathered(pc);
      await this.signal.answer(doc.from, pc.localDescription.sdp, doc.n).catch(() => pc.close());
    }
    const link = this.links.get(doc.to);
    if (doc.from === me && doc.answer && link && doc.an === link.n && link.pc.signalingState === 'have-local-offer') {
      await link.pc.setRemoteDescription({ type: 'answer', sdp: doc.answer });
    }
  }

  #receive(msg, from) {
    if (msg.id) {
      if (this.seen.has(msg.id)) return;
      this.seen.add(msg.id);
      this.#send(msg, from);
    }
    this.onMessage(msg, from);
  }

  #send(msg, except) {
    const text = JSON.stringify(msg);
    for (const [uid, l] of this.links) if (uid !== except && l.open) l.dc.send(text);
  }

  // To everyone (flooded); the message needs an id.
  broadcast(msg) {
    this.seen.add(msg.id);
    this.#send(msg);
  }

  // To one directly linked device only.
  to(uid, msg) {
    const l = this.links.get(uid);
    if (l?.open) l.dc.send(JSON.stringify(msg));
  }

  close() {
    for (const l of this.links.values()) l.pc.close();
    this.links.clear();
  }
}
