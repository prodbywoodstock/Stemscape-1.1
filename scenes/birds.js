// BIRDS ON WIRES: the song as a flock settling on power lines, like notes on a stave.
// A pitch is a wire: higher notes sit on higher wires. A stem is a kind of bird, big for low stems and small for high ones.
// A stem only has as many birds as it plays notes at once. They fly from wire to wire and land exactly on the note.
// Landing makes the wire bounce, and the bird sings while the note sounds. The highest stem is the most restless: its birds circle around
// when they have a while to wait. A bird without a note for long flies off. Drums are smoke from the
// chimneys, which jump on every hit. Vocals are an owl on the roof: it calls on every word, and its chest shows the frequencies. The sun crosses the sky once per song.

(() => {
  const LOOKS = {
    light: {                                                       // a pale morning
      PAPER: '#e9f0f3', INK: '#25313b', QUIET: '#5c6b77', CARD: '#ffffff', HORIZON: '#fbe3cf', SUN: '#fbd9b4', WIRE: '#64727d', ROOF: '#8b98a3', DRUMS: '#8a7f96', BEAK: '#e08a1e',
      COLORS: ['#d4463c', '#2b6cc0', '#1f8a5c', '#cc6a10', '#7d4bb5', '#118a96', '#c9488a', '#84603a'],
    },
    dark: {                                                        // dusk
      PAPER: '#191a2c', INK: '#f0edf2', QUIET: '#a09db5', CARD: '#20223a', HORIZON: '#4b3048', SUN: '#5b3c50', WIRE: '#7c7a95', ROOF: '#0e0f1b', DRUMS: '#aaa3bd', BEAK: '#ffc266',
      COLORS: ['#ff7d70', '#74acff', '#5dd69b', '#ffab5c', '#c79cf8', '#4fd0d8', '#ff98ca', '#d3ab80'],
    },
  };
  let PAPER, INK, QUIET, CARD, HORIZON, SUN, WIRE, ROOF, DRUMS, BEAK, COLORS;
  const wear = look => { ({ PAPER, INK, QUIET, CARD, HORIZON, SUN, WIRE, ROOF, DRUMS, BEAK, COLORS } = tinted(LOOKS[look])); };
  const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  const LEFT = 46, RIGHT = 1034, SPAN = RIGHT - LEFT, FLIGHT = 0.9;

  function prepare(song, w, h, look) {
    wear(look);
    const { midi, duration } = song, { lines: stems, drums, voice } = toLines(midi, COLORS.length);
    const head = headerSize(stems.length + !!voice + !!drums.length), view = viewOf(head, w, h);
    const roof = view.h - 55, all = stems.flatMap(s => s.notes);
    const stave = all.length ? spreadPitches({ notes: all }, stems, { high: 150, low: roof - (voice ? 270 : 125) }) : { ys: [200, 420, 640, 860, 1080], at: new Map() };
    const wires = stave.ys.map(y => ({ y, hits: [] }));

    const centre = s => s.notes.reduce((sum, n) => sum + n.pitch, 0) / s.notes.length;
    const low = Math.min(...stems.map(centre)), high = Math.max(...stems.map(centre)), tight = clamp((roof - 275) / wires.length / 62, 0.45, wires.length < 9 ? 1.5 : 1);
    const birds = [], perches = [], ranks = [...stems].sort((a, b) => centre(a) - centre(b));
    const settle = stem => {                                       // low stems first, so the restless ones know who is in the way
      const i = stems.indexOf(stem), rank = ranks.indexOf(stem), restless = stems.length > 1 && rank === ranks.length - 1;
      const line = { ...stem, at: new Map(), color: COLORS[stem.tint], opens: stem.notes[0].start, board: boardOf(stem.notes) };
      line.size = tight * (high > low ? lerp(52, 33, (centre(stem) - low) / (high - low)) : 42);
      line.pitches = [...new Set(stem.notes.map(n => n.pitch))].sort((a, b) => a - b);
      line.ys = line.pitches.map(p => stave.ys[stave.at.get(p)]);
      line.spots = spotsOf(line).map(s => {
        line.at.set(s.pitch, s.k);
        const wire = wires[stave.at.get(s.pitch)], y = s.y - line.size, wish = 150 + 780 * clamp((rank + 0.5) / stems.length + (stems.length > 1 ? 0.45 : 1) * ((s.k * 0.618 + 0.2) % 1 - 0.5), 0, 1);      // bass to the left, leads to the right
        let best = null;                                           // scattered like a real flock, with room around each bird
        for (let x = 140; x <= 940; x += 20) {
          const clear = Math.min(60, ...perches.map(b => Math.hypot(b.x - x, (b.y - y) * 1.15) - b.size - line.size));
          const score = clear - Math.abs(x - wish) * 0.12;
          if (!best || score > best.score) best = { x, score };
        }
        perches.push({ x: best.x, y, size: line.size });
        s.visits.forEach((v, j) => Object.assign(v, { x: clamp(best.x + (rank ? [0, 38, -38][j % 3] : 0), 130, 950), y, wire, name: s.name }));      // the bass always sits still
        for (const v of s.visits) wire.hits.push({ t: v.t, x: v.x, push: (8 + line.size * 0.3) * (0.5 + 0.5 * v.note.vel) });
        return s;
      });
      const visit = new Map(line.spots.flatMap(s => s.visits.map(v => [v.note, v])));
      line.birds = [];
      for (const group of onsets(stem.notes)) {                    // every note goes to the closest bird that is free
        const used = new Set();
        for (const note of [...group].sort((a, b) => a.pitch - b.pitch)) {
          const free = line.birds.filter(b => { const n = b.visits[b.visits.length - 1].note; return !used.has(b) && n.end - note.start < Math.min(0.15, (n.end - n.start) * 0.5); });
          const far = b => Math.abs(b.visits[b.visits.length - 1].note.pitch - note.pitch);
          let bird = free.reduce((a, b) => a && far(a) <= far(b) ? a : b, null);
          const v = visit.get(note);
          if (!bird) line.birds.push(bird = { size: line.size, line, way: v.x < w / 2 ? 1 : -1, restless, opens: v.t, visits: [] });
          v.prev = bird.visits[bird.visits.length - 1]; v.bird = bird;
          bird.visits.push(v); used.add(bird);
        }
      }
      line.visit = visit;
      birds.push(...line.birds);
      return line;
    };
    const settled = new Map(ranks.map(stem => [stem, settle(stem)])), lines = stems.map(stem => settled.get(stem));
    for (const wire of wires) wire.hits.sort((a, b) => a.t - b.t);
    const chimneys = [[250, 92, 74], [560, 66, 58], [800, 46, 44]].map(([x, up, wide], i) => ({ x, up, wide, ...drumKit(drums)[i] }));

    const keys = [...lines, ...extraKeys(midi, voice, drums, COLORS, DRUMS)];
    const owl = voice && { ...voice, color: COLORS[voice.tint], x: 682, y: roof - 2 };
    const camera = planCamera({
      view, bars: midi.bars, duration, home: [w / 2, view.h / 2, 1],
      grow: [...lines.flatMap(l => l.spots).map(s => ({ t: s.opens, box: [s.visits[0].x - 130, s.y - 150, s.visits[0].x + 130, s.y + 60] })),
        ...chimneys.filter(c => c.hits).map(c => ({ t: c.opens, box: [c.x - 130, roof - 340, c.x + 130, roof + 40] })), ...(owl ? [{ t: owl.opens, box: [owl.x - 130, owl.y - 220, owl.x + 130, owl.y + 40] }] : [])],
      targets: [...rideAlong(lines, (spot, note) => [spot.visits.find(v => v.note === note).x, spot.y]), ...stayPut(voice, owl?.x, owl?.y - 100)],
    });
    return { view, head, keys, wires, top: Math.min(...stave.ys), birds, owl, chimneys, roof, camera, beats: beatsOf(midi) };
  }

  // Height of a wire: it sags between the poles, and bounces around the last bird to land
  function wireAt({ y, hits }, x, t) {
    const u = ((x - LEFT) / SPAN % 1 + 1) % 1, hit = hits[countUntil(hits, t, 't') - 1], since = hit ? t - hit.t : 9;
    let bounce = 0;
    if (since < 1.4 && x > LEFT && x < RIGHT) bounce = hit.push * Math.sin(since * 24) * Math.exp(-since * 4.5) * (x < hit.x ? (x - LEFT) / (hit.x - LEFT) : (RIGHT - x) / (RIGHT - hit.x));
    return y + 88 * u * (1 - u) + bounce;
  }

  function draw(g, w, h, f, m) {
    wear(f.look);
    const { t } = f, { view, roof } = m, cam = cameraAt(m.camera, f.camera, t, m.beats);
    const sky = g.createLinearGradient(0, view.y + 120, 0, h - 80);
    sky.addColorStop(0, PAPER); sky.addColorStop(1, HORIZON);
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(view.x + view.w / 2, view.y + view.h / 2);
    g.rotate(cam.turn);
    g.scale(cam.zoom, cam.zoom);
    g.translate(-cam.x, -cam.y);
    g.lineCap = g.lineJoin = 'round';

    const day = t / f.duration;                                    // up on the left, down on the right
    const sx = lerp(120, w - 120, day), sy = roof + 130 - 900 * Math.sin(Math.PI * day), breeze = Math.sin(Math.PI * 2 * t * Math.max(1, Math.round(f.duration / 7)) / f.duration), side = cam.x - w / 2;
    haze(g, sx, sy, 420, 420, SUN, 0.9); g.fillStyle = orb(g, sx, sy, 105, mix(SUN, '#ffffff', 0.12), 0.1); g.beginPath(); g.arc(sx, sy, 105, 0, 7); g.fill();
    const puff = mix(mix(PAPER, HORIZON, 0.5), '#ffffff', shine(PAPER) > 0.4 ? 0.5 : 0.1);
    g.globalAlpha = 0.75; for (const [x, y, s, far] of [[250, 0.3, 150, 0.5], [850, 0.17, 190, 0.35], [610, 0.52, 120, 0.6], [60, 0.62, 170, 0.4], [1010, 0.66, 150, 0.5]]) cloud(g, x + 46 * (1 - far) * breeze + side * far, roof * y, s, puff, 0.1); g.globalAlpha = 1;
    for (const [k, up, far, seed] of [[0.3, 150, 0.4, 3], [0.55, 82, 0.22, 8]]) {      // the town further away, paler with distance
      const next = chance(seed), color = mix(HORIZON, ROOF, k); g.fillStyle = lit(g, roof - up, roof + 120, color, 0.06); g.beginPath(); g.moveTo(-700, roof + 900);
      for (let x = -700; x < w + 700;) { const a = 70 + 90 * next(), y = roof - up * (0.45 + 0.75 * next()), X = x + side * far; next() < 0.5 ? (g.lineTo(X, y), g.lineTo(X + a / 2, y - 34), g.lineTo(X + a, y)) : (g.lineTo(X, y), g.lineTo(X + a, y)); x += a; }
      g.lineTo(w + 1100, roof + 900); g.closePath(); g.fill();
    }

    for (const c of m.chimneys) if (c.hits) smoke(g, c, t, roof);
    town(g, w, m, t);
    if (m.owl) spotlight(g, [m.owl], o => drawOwl(g, o, f));
    g.strokeStyle = WIRE; g.lineWidth = 3;
    for (const wire of m.wires) {
      g.beginPath();
      for (let x = -700; x <= w + 700; x += x >= LEFT - 20 && x < RIGHT ? 14 : 40) g.lineTo(x, wireAt(wire, x, t));
      g.stroke();
    }
    for (const x of [LEFT, RIGHT]) {
      g.fillStyle = litX(g, x - 10, x + 10, WIRE, 0.34);
      g.beginPath(); g.roundRect(x - 9, m.top - 45, 18, 3000, 8); g.fill();
      for (const { y } of m.wires) { g.beginPath(); g.roundRect(x - 17, y - 6, 34, 12, 5); g.fill(); }
    }
    const playing = b => b.visits.some(v => t >= v.t && t < v.note.end);
    const sliding = new Set();                                     // a glide: the bird draws a line while it shoots over to the other wire
    for (const line of new Set(m.birds.map(b => b.line))) {
      const spot = v => [v.x, wireAt(v.wire, v.x, t) - v.bird.size];
      glides(g, line, t, (from, n) => { const v = line.visit.get(n), a = v && v.prev; return a && a.note.pitch === from ? swoop(spot(a), spot(v)) : null; },
        { wide: 12, head: (x, y, a, n) => { const b = line.visit.get(n).bird; sliding.add(b); drawBird(g, b, t, { x, y: y + b.size * 0.8, way: Math.cos(a) < 0 ? -1 : 1, flying: 1, tilt: 0 }); } });
    }
    spotlight(g, [...m.birds.filter(b => !playing(b)), ...m.birds.filter(playing)].filter(b => !sliding.has(b)), b => drawBird(g, b, t));
    g.restore();

    drawHeader(g, w, f, { ...m.head, keys: m.keys, ink: INK, quiet: QUIET, paper: PAPER, font: FONT,                    // light and airy
      type: { title: `italic 400 78px Candara, ${FONT}`, credit: `italic 400 37px Candara, ${FONT}`, side: `400 40px Candara, ${FONT}`, name: `400 31px Candara, ${FONT}`, note: `700 38px Candara, ${FONT}`, ink: f.look === 'dark' ? '#e9c3b8' : '#4b6478' } });
  }

  // Where a bird is: on its wire, hopping, or in the air. Every flight ends on the wire exactly when the note starts.
  function flightOf(b, last, next, t) {
    const perch = (v, x = v.x) => ({ x, y: wireAt(v.wire, x, t), way: b.way, flying: 0, tilt: 0, name: v.name });
    const start = b.opens < FLIGHT && Math.min(1.2, Math.max(0.2, (b.visits[1]?.t ?? 9) - 0.15));      // the wires are empty at the very start
    const rest = last && (!next || next.t - Math.max(last.note.end, last.t + 0.2) > 3);      // nobody sits around without a note for long
    const to = t < start ? b.visits[0] : !last || rest && next && t > next.t - FLIGHT ? next : null;
    if (to) {
      const k = t < start ? t / start : 1 - (to.t - t) / FLIGHT, away = (1 - k) ** 1.6, p = perch(to);
      if (k <= 0) return null;
      return { ...p, x: p.x - b.way * away * (b.way > 0 ? to.x + 300 : 1380 - to.x), y: p.y - 330 * away - 60 * Math.sin(Math.PI * k), flying: Math.min(1, (1 - k) * 6), tilt: 0.25 * (1 - k) };
    }
    if (rest) {
      const k = (t - Math.max(last.note.end, last.t + 0.2) - 0.25) / 1.3, p = perch(last), side = last.x < 540 ? -1 : 1;
      if (k <= 0) return p;
      if (k >= 1) return null;
      return { ...p, x: lerp(last.x, side < 0 ? -310 : 1390, 0.4 * k + 0.6 * k * k), y: p.y - 190 * easeInOut(k) - 50 * Math.sin(Math.PI * k), way: side, flying: Math.min(1, k * 8), tilt: -0.22 * Math.min(1, k * 5) };
    }
    if (cameFrom(next.note) === last.note.pitch) return perch(last);      // the glide takes it over
    const gap = next.t - last.t, free = Math.max(last.note.end, last.t + 0.2) + 0.12;
    if (b.restless && next.t - free > 0.75) {                      // time for a round through the sky
      const from = Math.max(free, next.t - 2.1), trip = next.t - from, side = last.x < 540 ? 1 : -1;
      if (t < from) return perch(last);
      const spot = k => [clamp(lerp(last.x, next.x, easeInOut(k)) + side * Math.min(270, trip * 170) * Math.sin(Math.PI * 2 * k) * Math.sin(Math.PI * k), 70, 1010), -Math.min(Math.max(0, lerp(last.y, next.y, k) - 55), 60 + trip * 85) * Math.sin(Math.PI * k) ** 0.8];
      const k = (t - from) / trip, [x, up] = spot(k), ahead = spot(Math.min(1, k + 0.03))[0] - spot(Math.max(0, k - 0.03))[0];
      return { name: last.name, x, y: lerp(wireAt(last.wire, x, t), wireAt(next.wire, x, t), easeInOut(k)) + up, way: Math.sign(ahead) || b.way, flying: Math.min(1, k * 9, (1 - k) * 9), tilt: 0 };
    }
    const far = next.x - last.x, long = Math.hypot(far, next.y - last.y), hop = Math.min(clamp(long / 900, 0.26, 0.5), gap * 0.6), k = 1 - (next.t - t) / hop;
    if (k <= 0) return perch(last);
    const x = lerp(last.x, next.x, k), y = lerp(wireAt(last.wire, x, t), wireAt(next.wire, x, t), easeInOut(k));
    return { name: last.name, tilt: 0, x, y: y - 4 * k * (1 - k) * (b.size * 0.95 + long * 0.1), way: Math.abs(far) > 20 ? Math.sign(far) : b.way, flying: Math.sin(Math.PI * k) };
  }

  function drawBird(g, b, t, place) {
    const i = countUntil(b.visits, t, 't'), last = b.visits[i - 1], next = b.visits[i];
    let at = place || flightOf(b, last, next, t);
    if (!at) return;
    const off = 1 - stays(t);
    if (off) { const side = at.x < 540 ? -1 : 1; at = { ...at, x: lerp(at.x, side < 0 ? -330 : 1410, off ** 1.5), y: at.y - 240 * off, way: side, flying: Math.max(at.flying, Math.min(1, off * 8)), tilt: -0.2 * Math.min(1, off * 5) }; }      // the flock leaves at the end
    const { x, y, way, flying, tilt } = at, name = at.name || last.name;
    const { on, swell } = last ? notePulse(last.note, t) : { on: false, swell: 0 }, energy = b.line.energy ? b.line.energy(t) * 0.25 : 0;
    const r = b.size * (0.88 + 0.3 * b.line.stage(t)) * (1 + 0.62 * swell + energy), color = mix(mix(b.line.color, PAPER, 0.42), b.line.color, last ? swell * 3 : 1);

    g.save();
    g.translate(x, y); g.scale(way * r, r); g.rotate(tilt);
    g.strokeStyle = INK; g.lineWidth = 0.075;
    if (flying < 0.2) { g.beginPath(); for (const leg of [-0.24, 0.2]) { g.moveTo(leg, 0); g.lineTo(leg, -0.3); } g.stroke(); }
    g.fillStyle = mix(color, INK, 0.22);                           // tail
    g.beginPath(); g.moveTo(-0.55, -1.35); g.lineTo(-1.75, -0.92); g.lineTo(-1.66, -0.6); g.lineTo(-0.5, -0.55); g.closePath(); g.fill();
    if (flying > 0.05) {                                           // far wing
      g.save(); g.translate(-0.05, -1.5); g.rotate(-0.5 - 0.75 * Math.sin(t * 38) * flying); wing(g, flying); g.restore();
    }
    g.fillStyle = orb(g, 0, -1.15, 1.02, color, 0.3, way); g.beginPath(); g.ellipse(0, -1.15, 1.02, 0.95, 0, 0, 7); g.fill();
    if (b.line.tint % 2) { g.strokeStyle = color; g.lineWidth = 0.13; g.beginPath(); for (const [cx, cy] of [[-0.12, -2.5], [0.16, -2.52]]) { g.moveTo(0.22, -1.95); g.lineTo(cx, cy); } g.stroke(); }      // a crest
    const gape = on ? 0.2 : 0;                                     // singing
    g.fillStyle = BEAK;
    g.beginPath(); g.moveTo(0.86, -1.68); g.lineTo(1.44, -1.5 - gape); g.lineTo(0.98, -1.42); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(0.98, -1.44); g.lineTo(1.34, -1.38 + gape); g.lineTo(0.99, -1.24); g.closePath(); g.fill();
    g.fillStyle = orb(g, -0.06, -1.02, 0.62, CARD, 0.1, way); g.beginPath(); g.arc(-0.06, -1.02, 0.62, 0, 7); g.fill();
    g.fillStyle = CARD; g.beginPath(); g.arc(0.58, -1.67, 0.15, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(0.61, -1.67, 0.085, 0, 7); g.fill();
    if (flying > 0.05) { g.fillStyle = mix(color, INK, 0.12); g.save(); g.translate(-0.25, -1.35); g.rotate(-0.35 - 0.85 * Math.sin(t * 38) * flying); wing(g, flying); g.restore(); }
    g.restore();
    if (r * 0.62 < 17 || flying > 0.5 && !last) return;
    g.fillStyle = INK; g.font = `700 ${r * (name.length > 3 ? 0.46 : name.length > 2 ? 0.56 : 0.7)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(name, x - way * 0.06 * r, y - r * 1.0);
  }

  function drawOwl(g, o, f) {
    const { t } = f, { hit, level, on } = sung(o, t), r = 66 * (1 + 0.1 * level + 0.12 * hit), awake = t >= o.opens - 0.3, color = mix(mix(o.color, PAPER, 0.4), o.color, 0.35 + level + hit);
    for (const side of [-1, 1]) soundWaves(g, o, t, { x: o.x + side * 40, y: o.y - 118, angle: side > 0 ? -0.45 : Math.PI + 0.45, size: 125, color: o.color });
    g.save(); g.translate(o.x, o.y); g.scale(r, r * (1 + 0.07 * hit)); g.rotate(0.05 * Math.sin(t * 1.7));
    g.fillStyle = mix(color, INK, 0.25);                           // wings, lifted when it calls
    for (const side of [-1, 1]) { g.save(); g.translate(side * 0.62, -1.25); g.rotate(-side * (0.12 + 0.75 * hit)); g.beginPath(); g.ellipse(side * 0.1, 0.5, 0.26, 0.66, 0, 0, 7); g.fill(); g.restore(); }
    g.strokeStyle = BEAK; g.lineWidth = 0.1; g.beginPath(); for (const x of [-0.28, -0.14, 0.14, 0.28]) { g.moveTo(x, -0.1); g.lineTo(x * 1.1, 0.03); } g.stroke();
    g.fillStyle = orb(g, 0, -1.3, 1.45, color, 0.28); g.beginPath(); g.moveTo(-0.72, -1.95); g.quadraticCurveTo(-0.62, -2.3, -0.66, -2.62); g.quadraticCurveTo(-0.3, -2.45, 0, -2.4); g.quadraticCurveTo(0.3, -2.45, 0.66, -2.62); g.quadraticCurveTo(0.62, -2.3, 0.72, -1.95); g.bezierCurveTo(1.02, -0.9, 0.75, -0.06, 0, -0.06); g.bezierCurveTo(-0.75, -0.06, -1.02, -0.9, -0.72, -1.95); g.fill();
    g.fillStyle = CARD; g.beginPath(); g.ellipse(0, -0.78, 0.56, 0.6, 0, 0, 7); g.fill();
    g.fillStyle = o.color; voiceBars(f, o, 5).forEach((v, i) => { const tall = 0.1 + 0.8 * v * [0.7, 0.95, 1, 0.95, 0.7][i]; g.beginPath(); g.roundRect(-0.43 + i * 0.185, -0.78 - tall / 2, 0.12, tall, 0.06); g.fill(); });
    for (const x of [-0.32, 0.32]) {
      g.fillStyle = CARD; g.beginPath(); g.arc(x, -1.86, 0.32, 0, 7); g.fill();
      g.fillStyle = g.strokeStyle = INK; g.lineWidth = 0.08; g.beginPath();
      if (!awake || on && hit < 0.35 && level > 0.45) { g.arc(x, -1.92, 0.17, 0.35, Math.PI - 0.35); g.stroke(); } else { g.arc(x, -1.86, 0.17 + 0.05 * hit, 0, 7); g.fill(); }
    }
    const gape = on ? 0.1 + 0.22 * Math.max(level, hit) : 0;
    g.fillStyle = BEAK; g.beginPath(); g.moveTo(-0.14, -1.68); g.lineTo(0.14, -1.68); g.lineTo(0, -1.45 - gape * 0.2); g.closePath(); g.fill();
    if (gape) { g.beginPath(); g.moveTo(-0.1, -1.5 + gape * 0.4); g.lineTo(0.1, -1.5 + gape * 0.4); g.lineTo(0, -1.36 + gape); g.closePath(); g.fill(); }
    g.restore();
  }

  function wing(g, size) {
    g.beginPath(); g.moveTo(0.3, 0.1); g.quadraticCurveTo(0.2, -1 * size, -0.75, -1.5 * size); g.quadraticCurveTo(-0.85, -0.5 * size, -0.35, 0.2); g.closePath(); g.fill();
  }

  function smoke(g, c, t, roof) {
    for (let i = countUntil(c.hits, t, 't') - 1; i >= 0 && t - c.hits[i].t < 1.2; i--) {
      const k = (t - c.hits[i].t) / 1.2, size = c.wide * (0.35 + 0.75 * easeOut(k)) * (0.6 + 0.4 * c.hits[i].vel);
      g.globalAlpha = 0.75 * (1 - k) ** 1.4;
      const px = c.x + 46 * k * k, py = roof - c.up - 12 - 210 * easeOut(k); g.fillStyle = orb(g, px, py, size, DRUMS, 0.26);
      g.beginPath(); g.arc(px, py, size, 0, 7); g.arc(px + size * 0.75, py + size * 0.3, size * 0.6, 0, 7); g.arc(px - size * 0.7, py + size * 0.35, size * 0.55, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }

  function town(g, w, { chimneys, roof }, t) {
    for (const c of chimneys) {
      const { x, wide } = c, hit = c.hits ? struck(c.hits, t, 8) : 0, up = c.up + 20 * hit;
      g.fillStyle = litX(g, x - wide / 2, x + wide / 2, mix(ROOF, DRUMS, hit * 1.2), 0.16); g.fillRect(x - wide / 2, roof - up, wide, up + 80); g.beginPath(); g.roundRect(x - wide / 2 - 8, roof - up - 12, wide + 16, 20, 4); g.fill();
    }
    const near = g.createLinearGradient(0, roof - 20, 0, roof + 260); near.addColorStop(0, mix(ROOF, HORIZON, 0.2)); near.addColorStop(1, mix(ROOF, '#000000', 0.22));
    g.fillStyle = near; g.beginPath(); g.moveTo(-900, roof + 2200);
    for (const [x, y] of [[-900, 60], [-420, -20], [-120, 70], [110, 70], [320, -18], [470, 45], [500, 45], [690, -8], [830, 18], [1000, 70], [1180, 10], [1500, 80], [2000, 40]]) g.lineTo(x, roof + y);
    g.lineTo(2000, roof + 2200); g.closePath(); g.fill();
    for (const [x, y, d] of [[330, 62, 0], [690, 66, 2], [905, 112, 1], [150, 126, 3]]) {      // attic windows with somebody home
      const on = 0.6 + 0.1 * Math.sin(t * 1.7 + d); haze(g, x, roof + y, 62, 62, BEAK, 0.3 * on);
      g.fillStyle = mix(ROOF, '#000000', 0.35); g.beginPath(); g.roundRect(x - 21, roof + y - 25, 42, 50, [20, 20, 3, 3]); g.fill();
      g.fillStyle = mix(ROOF, BEAK, on); g.beginPath(); g.roundRect(x - 15, roof + y - 19, 30, 40, [15, 15, 2, 2]); g.fill(); g.fillStyle = mix(ROOF, '#000000', 0.35); g.fillRect(x - 2, roof + y - 19, 4, 40); g.fillRect(x - 15, roof + y - 1, 30, 4);
    }
  }

  SCENES.push({ id: 'birds', name: 'Birds on wires', starts: 'light', looks: LOOKS, prepare, draw });
})();
