// FISH TANK: every stem is a fish, and its notes are bubbles.
// The fish swims to the height of the note, so higher notes are higher in the water, and blows a bubble exactly on the hit.
// The bubble holds while the note sounds, then wobbles up to the surface. The first time a fish plays a pitch, its coral on
// the sea bed grows a new branch, so by the end the whole reef is there. Low stems are big fish. The kick makes the water
// slosh, the snare claps a clam and the hats click a crab's claws. Vocals are an octopus that sings every word and waves
// its arms with the frequencies. The little submarine crosses the tank once per song.

(() => {
  const LOOKS = {
    light: {                                                       // a sunlit lagoon
      PAPER: '#e6f4f2', INK: '#173640', QUIET: '#4d6a72', CARD: '#ffffff', WATER: '#bfe5e6', DEEP: '#7fc3cd', RAY: '#ffffff', SAND: '#f0dcb4', GRAIN: '#d9bf8f', WEED: '#5fa98c', STEEL: '#8aa5ad', DRUMS: '#c2603c',
      COLORS: ['#e2483f', '#1f66c1', '#b86a00', '#12805a', '#8347b5', '#0b7f96', '#c93f83', '#86592f'],
    },
    dark: {                                                        // the tank at night, lit from above
      PAPER: '#0a1626', INK: '#eaf6f7', QUIET: '#8ea9b8', CARD: '#f3fbff', WATER: '#103350', DEEP: '#0a1c36', RAY: '#7fd4ff', SAND: '#2d3550', GRAIN: '#465074', WEED: '#1f6b68', STEEL: '#5d7692', DRUMS: '#ff9a6e',
      COLORS: ['#ff7768', '#6db1ff', '#ffc04d', '#4fdc9c', '#c798ff', '#3fd3e0', '#ff8fc6', '#dcae80'],
    },
  };
  let PAPER, INK, QUIET, CARD, WATER, DEEP, RAY, SAND, GRAIN, WEED, STEEL, DRUMS, COLORS;
  const wear = look => { ({ PAPER, INK, QUIET, CARD, WATER, DEEP, RAY, SAND, GRAIN, WEED, STEEL, DRUMS, COLORS } = tinted(LOOKS[look])); };
  const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  // Body length and height, tail, and markings: one kind of fish per colour
  const KINDS = [
    { long: 1.25, tall: 0.78, tail: 'fork', mark: 'bands' }, { long: 1.1, tall: 0.95, tail: 'fan', mark: 'stripe' }, { long: 1.5, tall: 0.62, tail: 'fork', mark: 'plain' }, { long: 1, tall: 1.05, tail: 'fan', mark: 'dots' },
    { long: 1.35, tall: 0.72, tail: 'fan', mark: 'bands' }, { long: 1.15, tall: 0.85, tail: 'fork', mark: 'dots' }, { long: 1.05, tall: 1, tail: 'fan', mark: 'plain' }, { long: 1.45, tall: 0.66, tail: 'fork', mark: 'stripe' },
  ];
  const SURFACE = 62;

  function prepare(song, w, h, look) {
    wear(look);
    const { midi, duration } = song, { lines: stems, drums, voice } = toLines(midi, COLORS.length), count = stems.length;
    const head = headerSize(count + !!voice + !!drums.length), view = viewOf(head, w, h), bed = view.h - 70;
    const passes = Math.max(2, Math.round(duration / clamp(barAt(midi.bars, 0).length * 2, 3, 5) / 2) * 2), pass = duration / passes;      // whole trips, so it loops
    const centre = s => s.notes.reduce((sum, n) => sum + n.pitch, 0) / s.notes.length, order = [...stems].sort((a, b) => centre(a) - centre(b));
    const places = count + !!voice, wide = (w - 120) / Math.max(1, places);
    const lines = stems.map((stem, i) => {
      const rank = order.indexOf(stem), size = Math.min(count > 1 ? lerp(88, 64, rank / (count - 1)) : 84, wide * 0.25), home = 60 + wide * (i + !!voice + 0.5);      // every stem has its own water, bass on the left
      const line = { ...spreadPitches(stem, stems, { high: SURFACE + 110, low: bed - 250 }), color: COLORS[stem.tint], kind: KINDS[stem.tint], size, rank, opens: stem.notes[0].start, board: boardOf(stem.notes) };
      const lap = t => t / pass + (home < w / 2 ? 0.5 : 1.5) + (i % 3 - 1) * 0.22, gap = line.ys.length > 1 ? Math.min(...line.ys.slice(1).map((y, k) => line.ys[k] - y)) : 99;
      line.home = home;
      line.x = t => home - 0.48 * size * clamp(line.way(t) * 4, -1, 1);
      line.way = t => Math.sin(Math.PI * lap(t));
      line.groups = onsets(stem.notes).map(g => ({ t: g[0].start, y: g.reduce((s, n) => s + line.ys[line.at.get(n.pitch)], 0) / g.length }));
      line.bubbles = stem.notes.map((note, i) => {
        const side = Math.sign(line.way(note.start)) || 1, x = home + side * size * 1.5;
        return { note, t: note.start, end: Math.max(note.end, note.start + 0.18), x, y: line.ys[line.at.get(note.pitch)], r: Math.max(22, Math.min(size * 0.6 + 10 * note.vel, 60, wide * 0.17, gap * 0.48)) * weight(note), sway: i * 2.4, name: noteName(note) };
      });
      line.spots = spotsOf(line);
      for (const b of line.bubbles) if (cameFrom(b.note) !== null) b.from = line.bubbles.findLast(a => a.note.pitch === b.note.from && a.t < b.t);      // it drifts over from that one
      return line;
    });
    // The reef: one coral per stem along the bed, one branch per pitch
    lines.forEach((line, i) => {
      line.reef = { x: 60 + wide * (i + !!voice + 0.5), branches: [...line.spots].sort((a, b) => a.opens - b.opens).map((s, k, all) => {
        const n = all.length, side = n > 1 ? s.k / (n - 1) * 2 - 1 : 0;
        return { t: s.opens, pitch: s.pitch, angle: -Math.PI / 2 + side * 0.95, long: lerp(170, 95, Math.abs(side)) * clamp(wide / 230, 0.5, 1.1) * (0.85 + 0.15 * (k % 2)) };
      }) };
      line.byPitch = new Map(line.spots.map(s => [s.pitch, s.visits]));
    });

    const octopus = voice && { ...voice, color: COLORS[voice.tint], x: count ? 60 + wide / 2 : w / 2, y: bed - 120, size: clamp(wide * 0.3, 44, 78) };
    const kit = drumKit(drums), kick = kit.find(d => d.name === 'Kick');
    const toys = kit.filter(d => d.name !== 'Kick').map((d, i) => ({ ...d, x: i ? w * 0.36 : w * 0.8 }));
    const keys = [...lines, ...extraKeys(midi, voice, drums, COLORS, DRUMS)], next = chance(8);
    const weeds = Array.from({ length: 11 }, (_, i) => ({ x: 30 + i * 104 + 40 * next(), tall: 110 + 190 * next(), lean: next() * 6 })), rays = Array.from({ length: 5 }, (_, i) => ({ x: 90 + i * 220 + 80 * next(), wide: 60 + 90 * next() }));
    const camera = planCamera({
      view, bars: midi.bars, duration, home: [w / 2, view.h / 2, 1],
      grow: [...lines.flatMap(l => l.bubbles.slice(0, 200).map(b => ({ t: b.t, box: [b.x - 130, b.y - 130, b.x + 130, b.y + 130] }))), { t: 0, box: [140, bed - 420, w - 140, bed] }, ...(octopus ? [{ t: octopus.opens, box: [octopus.x - 150, octopus.y - 160, octopus.x + 150, bed] }] : [])],
      targets: [...lines.map(line => ({ part: line.part, notes: line.notes, at: t => t < line.opens ? null : [line.x(t), depth(line, t)] })), ...stayPut(voice, octopus?.x, octopus?.y)],
    });
    return { view, head, keys, lines: [...lines].sort((a, b) => a.rank - b.rank), octopus, kick, toys, weeds, rays, bed, grain: speckle(220, 420, GRAIN, 2.2, 6), camera, beats: beatsOf(midi) };
  }

  // The height a fish swims at: there on the note, on its way to the next just before it
  function depth({ groups }, t) {
    const i = countUntil(groups, t, 't'), last = groups[i - 1], next = groups[i];
    if (!last || !next) return (last || next).y;
    return lerp(last.y, next.y, easeInOut(1 - (next.t - t) / Math.min(0.4, (next.t - last.t) * 0.85)));
  }
  const waterAt = (x, t, slosh) => SURFACE + 5 * Math.sin(x * 0.014 + t * 1.6) + 4 * Math.sin(x * 0.031 - t * 2.1) + 30 * slosh * Math.sin(x * 0.012 + t * 9);

  function draw(g, w, h, f, m) {
    wear(f.look);
    const { t } = f, { view, bed } = m, cam = cameraAt(m.camera, f.camera, t, m.beats), slosh = m.kick ? struck(m.kick.hits, t, 5) : 0;
    g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
    g.save();
    g.translate(view.x + view.w / 2, view.y + view.h / 2);
    g.rotate(cam.turn); g.scale(cam.zoom, cam.zoom); g.translate(-cam.x, -cam.y);
    g.lineCap = g.lineJoin = 'round';

    const sea = g.createLinearGradient(0, SURFACE, 0, bed);
    sea.addColorStop(0, WATER); sea.addColorStop(1, DEEP);
    g.fillStyle = sea; g.beginPath(); g.moveTo(-700, bed + 1600);
    for (let x = -700; x <= w + 700; x += 20) g.lineTo(x, waterAt(x, t, slosh));
    g.lineTo(w + 700, bed + 1600); g.closePath(); g.fill();
    g.strokeStyle = CARD; g.globalAlpha = 0.7; g.lineWidth = 5 + 6 * slosh; g.beginPath(); for (let x = -700; x <= w + 700; x += 20) g.lineTo(x, waterAt(x, t, slosh)); g.stroke();
    g.fillStyle = RAY;                                             // light from above
    for (const r of m.rays) { const lean = 40 * Math.sin(t * 0.5 + r.x); g.globalAlpha = 0.09; g.beginPath(); g.moveTo(r.x, SURFACE + 14); g.lineTo(r.x + r.wide, SURFACE + 14); g.lineTo(r.x + r.wide * 2 - 170 + lean, bed); g.lineTo(r.x - 230 + lean, bed); g.fill(); }
    g.globalAlpha = 1;

    const side = cam.x - w / 2;
    for (const [k, up, far, seed] of [[0.35, 330, 0.5, 4], [0.7, 190, 0.28, 11]]) {      // rocks further away are paler
      const next = chance(seed); g.fillStyle = lit(g, bed - up, bed, mix(WATER, DEEP, k), 0.07); g.beginPath(); g.moveTo(-700, bed + 60);
      for (let x = -700; x < w + 700;) { const a = 130 + 150 * next(), y = bed - up * (0.3 + 0.8 * next()); g.quadraticCurveTo(x + a * 0.3 + side * far, y - 40, x + a * 0.55 + side * far, y); g.quadraticCurveTo(x + a * 0.8 + side * far, y + 30, x + a + side * far, bed - up * 0.16); x += a; }
      g.lineTo(w + 900, bed + 60); g.closePath(); g.fill();
    }
    g.fillStyle = mix(DEEP, WATER, 0.3); for (let i = 0; i < 9; i++) { const lap = (t / f.duration + (i % 3) * 0.035) % 1, x = lerp(w + 260, -260, lap) + (i / 3 | 0) * 54 + side * 0.4, y = bed * 0.42 + (i * 37 % 5) * 21 + 8 * Math.sin(t * 2 + i); g.beginPath(); g.ellipse(x, y, 15, 5.5, 0, 0, 7); g.moveTo(x + 12, y); g.lineTo(x + 24, y - 7); g.lineTo(x + 24, y + 7); g.fill(); }      // a school in the distance
    submarine(g, lerp(80, w - 80, t / f.duration), SURFACE + 46 + 5 * Math.sin(t * 1.3), t);
    const swing = t * 1.2;
    g.strokeStyle = WEED;
    for (const s of m.weeds) { g.globalAlpha = 0.55; g.lineWidth = 15; const lean = 18 * Math.sin(swing + s.lean) + 46 * slosh * Math.sin(t * 9 + s.lean); g.beginPath(); g.moveTo(s.x, bed + 20); g.bezierCurveTo(s.x - 26, bed - s.tall * 0.35, s.x + 28 + lean * 0.5, bed - s.tall * 0.65, s.x + lean, bed - s.tall); g.stroke(); }
    g.globalAlpha = 1;
    const dune = x => bed - 6 - 13 * Math.sin(x * 0.008 + 1) - 6 * Math.sin(x * 0.021);
    spotlight(g, m.lines, line => coral(g, line, dune(line.reef.x), t, slosh));
    g.beginPath(); for (let x = -700; x <= w + 700; x += 30) g.lineTo(x, dune(x)); g.lineTo(w + 700, bed + 1700); g.lineTo(-700, bed + 1700); g.closePath();
    g.fillStyle = SAND; g.fill(); g.fillStyle = g.createPattern(m.grain, 'repeat'); g.fill();
    g.strokeStyle = RAY; g.lineWidth = 5; g.globalAlpha = 0.16; g.beginPath();      // light playing on the sand
    for (let i = 0; i < 9; i++) for (let x = 0, at = i * 131 - 60; x <= 150; x += 15) g[x ? 'lineTo' : 'moveTo'](at + x, bed + 18 + (i * 29 % 60) + 7 * Math.sin(x * 0.06 + i + t * 1.6));
    g.stroke(); g.globalAlpha = 1;
    for (const line of m.lines) if (t > line.opens && stays(t) > 0.6 && beside(line.part) > 0.5) softSpot(g, line.x(t), dune(line.x(t)) + 20, line.size * 1.5, line.size * 0.24, 0.32);
    for (const d of m.toys) softSpot(g, d.x + 6, dune(d.x) + 30, 92, 17, 0.5);
    for (const d of m.toys) d.name === 'Snare' ? clam(g, d, dune(d.x) + 24, t) : crab(g, d, dune(d.x) + 26, t);
    if (m.octopus) spotlight(g, [m.octopus], o => sing(g, o, f));

    spotlight(g, m.lines, line => fish(g, line, t));
    for (const line of m.lines) glides(g, line, t, (from, n) => { const b = line.bubbles.find(b => b.note === n); return b?.from ? [[b.from.x, b.from.y], [(b.from.x + b.x) / 2, (b.from.y + b.y) / 2], [b.x, b.y]] : null; }, { wide: 18, color: mix(line.color, RAY, 0.35) });
    spotlight(g, m.lines, line => { for (let i = countUntil(line.bubbles, t, 't') - 1; i >= 0 && t - line.bubbles[i].t < 14; i--) bubble(g, line, line.bubbles[i], t, slosh); });
    m.near ??= painted(300, 620, c => { c.filter = 'blur(7px)'; c.strokeStyle = mix(DEEP, '#000000', 0.45); c.lineCap = 'round'; for (const [x, tall, lean] of [[20, 560, 60], [75, 400, 90], [130, 250, 50]]) { c.lineWidth = 34; c.beginPath(); c.moveTo(x, 640); c.bezierCurveTo(x - 50, 640 - tall * 0.4, x + lean, 640 - tall * 0.6, x + lean * 0.5, 640 - tall); c.stroke(); } });
    for (const s of [1, -1]) { g.save(); g.translate(s > 0 ? -235 : w + 235, bed - 110); g.scale(s, 1); g.rotate(0.025 * Math.sin(swing + s)); g.globalAlpha = 0.62; g.drawImage(m.near, -side * s * 0.3, 0); g.restore(); }      // weed right in front of us
    g.restore();
    drawHeader(g, w, f, { ...m.head, keys: m.keys, ink: INK, quiet: QUIET, paper: PAPER, font: FONT,                    // soft as water
      type: { title: `700 76px Candara, ${FONT}`, credit: `400 37px Candara, ${FONT}`, side: `400 40px Candara, ${FONT}`, name: `400 31px Candara, ${FONT}`, note: `700 38px Candara, ${FONT}`, mark: MARKS.bubbles, ink: f.look === 'dark' ? '#a5e3ee' : '#1f6f80' } });
  }

  function bubble(g, line, b, t, slosh) {
    const since = t - b.t, free = Math.max(0, t - b.end), { swell, ring, on } = notePulse(b.note, t);
    const up = 95 * free + 130 * free * free, slide = b.from ? 1 - glideAt(b.note, t).k : 0, y = b.y - up + (slide && (b.from.y - b.y) * slide), top = waterAt(b.x, t, slosh) + 12;
    if (y < top - 18) return;
    const pop = clamp((y - top) / 60, 0, 1) * clamp((0.5 - free) / 0.35, 0, 1) * stays(t), small = 1 - 0.55 * clamp(free / 0.7, 0, 1), r = b.r * small * popIn(since / 0.12 + 0.35) * (1 + 0.22 * Math.max(0, swell) + (on && line.energy ? 0.12 * line.energy(t) : 0));
    if (!pop) return;
    const x = b.x + (slide && (b.from.x - b.x) * slide) + 15 * Math.sin(free * 3.2 + b.sway) * Math.min(1, free * 2);
    if (ring < 1) { g.globalAlpha = (1 - ring) ** 1.5; g.strokeStyle = line.color; g.lineWidth = 8 * (1 - ring) + 1; g.beginPath(); g.arc(b.x, b.y, b.r + 44 * easeOut(ring), 0, 7); g.stroke(); }
    const solid = clamp(1 - free / 0.35, 0, 1);
    g.fillStyle = line.color; g.globalAlpha = (0.22 + 0.72 * solid) * pop; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.globalAlpha = pop; g.strokeStyle = line.color; g.lineWidth = 4; g.stroke();
    g.globalAlpha = pop * (0.35 + 0.6 * solid); gloss(g, x, y, r, 0.9);
    g.strokeStyle = CARD; g.globalAlpha = 0.85 * pop; g.lineWidth = r * 0.1; g.beginPath(); g.arc(x, y, r * 0.76, 3.5, 4.5); g.stroke();
    if (solid > 0.05) {
      g.globalAlpha = solid; g.fillStyle = wordsOn(line.color, CARD, '#12222a');
      g.font = `700 ${r * (b.name.length > 2 ? 0.8 : 1)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.name, x, y + r * 0.06);
    }
    g.globalAlpha = 1;
  }

  function fish(g, line, t) {
    const last = line.notes[countUntil(line.notes, t, 'start') - 1], { swell, on } = last ? notePulse(last, t) : { swell: 0, on: false }, { kind, color } = line;
    const come = easeOut((t - Math.max(0, line.opens - 1.1)) / (line.opens < 1.1 ? 1.35 : 1)) * stays(t), turn = clamp(line.way(t) * 4, -1, 1) * clamp(1 - 8 * (1 - stays(t)), -1, 1), from = line.home < 540 ? -1 : 1, side = Math.abs(turn) < 0.25 ? 0.25 * (Math.sign(turn) || 1) : turn;      // seen from the front as it turns
    const s = line.size * (0.88 + 0.28 * line.stage(t)) * (1 + 0.16 * swell), x = line.x(t) + (1 - come) * from * (from < 0 ? line.home + 330 : 1410 - line.home), y = depth(line, t) + 6 * Math.sin(t * 2 + line.rank), L = kind.long, H = kind.tall, wag = Math.sin(t * 9 + line.rank) * (0.18 + 0.2 * swell);
    if (come <= 0) return;
    g.save(); g.translate(x, y); g.scale(s * side, s); g.rotate(clamp((depth(line, t + 0.08) - depth(line, t)) / 160, -0.35, 0.35));
    const dark = mix(color, '#000000', 0.25), pale = mix(color, '#ffffff', 0.45);
    g.fillStyle = dark; g.beginPath(); g.moveTo(-L * 0.8, 0);      // tail
    if (kind.tail === 'fork') { g.lineTo(-L * 1.45, -H * 0.8 + wag); g.lineTo(-L * 1.2, wag); g.lineTo(-L * 1.45, H * 0.8 + wag); } else g.bezierCurveTo(-L * 1.2, -H * 0.9 + wag, -L * 1.7, -H * 0.6 + wag, -L * 1.5, wag), g.bezierCurveTo(-L * 1.7, H * 0.6 + wag, -L * 1.2, H * 0.9 + wag, -L * 0.8, 0);
    g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-L * 0.55, -H * 0.6); g.quadraticCurveTo(-L * 0.1, -H * 1.55, L * 0.4, -H * 0.65); g.closePath(); g.fill();      // back fin
    g.beginPath(); g.moveTo(-L * 0.3, H * 0.7); g.lineTo(-L * 0.5, H * 1.25); g.lineTo(L * 0.1, H * 0.8); g.closePath(); g.fill();
    const body = () => { g.beginPath(); g.moveTo(L, 0); g.bezierCurveTo(L * 0.75, -H * 1.1, -L * 0.45, -H * 1.1, -L * 0.95, 0); g.bezierCurveTo(-L * 0.45, H * 1.1, L * 0.75, H * 1.1, L, 0); };
    body(); g.fillStyle = lit(g, -H * 0.85, H * 0.8, color, 0.27); g.fill();
    g.save(); body(); g.clip();
    g.fillStyle = pale; g.beginPath(); g.ellipse(0, H * 0.75, L, H * 0.42, 0, 0, 7); g.fill();
    g.fillStyle = kind.mark === 'bands' ? pale : dark;
    if (kind.mark === 'bands') for (const bx of [-0.45, 0.12]) { g.beginPath(); g.ellipse(L * bx, 0, L * 0.11, H, 0, 0, 7); g.fill(); }
    if (kind.mark === 'stripe') { g.beginPath(); g.roundRect(-L, -H * 0.16, L * 1.5, H * 0.2, 0.08); g.fill(); }
    if (kind.mark === 'dots') for (const [dx, dy] of [[-0.5, -0.2], [-0.2, -0.45], [-0.15, 0], [0.12, -0.25], [-0.45, 0.2]]) { g.beginPath(); g.arc(L * dx, H * dy, 0.08, 0, 7); g.fill(); }
    g.restore();
    g.fillStyle = dark; g.save(); g.translate(0, H * 0.18); g.rotate(0.5 + 0.4 * Math.sin(t * 7)); g.beginPath(); g.ellipse(-0.18, 0.05, 0.28, 0.13, 0, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(L * 0.52, -H * 0.22, 0.17, 0, 7); g.fill();
    g.fillStyle = '#12222a'; g.beginPath(); g.arc(L * 0.56, -H * 0.2, 0.095, 0, 7); g.fill();
    g.beginPath(); g.ellipse(L * 0.95, H * 0.12, on ? 0.09 : 0.03, on ? 0.12 + 0.08 * swell : 0.035, 0, 0, 7); g.fill();      // blowing
    g.restore();
  }

  function coral(g, line, ground, t, slosh) {
    const { x, branches } = line.reef, edge = mix(line.color, INK, 0.2);
    g.lineCap = 'round';
    for (const b of branches) {
      const k = popIn((t - b.t) / (b.t < 0.1 ? 0.85 : 0.5) + 0.02) * stays(t); if (t < b.t) continue;
      const visits = line.byPitch.get(b.pitch), hit = notePulse(visits[countUntil(visits, t, 't') - 1].note, t).swell, long = b.long * k * (1 + 0.1 * hit), a = b.angle + 0.03 * Math.sin(t * 1.4 + b.long) + 0.08 * slosh * Math.sin(t * 9);
      const ex = x + long * Math.cos(a), ey = ground + 10 + long * Math.sin(a), mx = x + long * 0.5 * Math.cos(a * 0.5 - Math.PI / 4), my = ground + 10 + long * 0.55 * Math.sin(a);
      const color = mix(mix(line.color, DEEP, 0.4), line.color, 0.3 + 1.4 * hit);
      for (const [c, wide] of [[edge, 23], [color, 18]]) {
        g.strokeStyle = c; g.lineWidth = wide; g.beginPath(); g.moveTo(x, ground + 14); g.quadraticCurveTo(mx, my, ex, ey);
        for (const s of [-1, 1]) { g.moveTo(mx, my); g.lineTo(mx + long * 0.24 * Math.cos(a + s * 0.8), my + long * 0.24 * Math.sin(a + s * 0.8)); }
        g.stroke();
      }
      g.fillStyle = mix(line.color, '#ffffff', 0.5); g.beginPath(); g.arc(ex, ey, 6 + 8 * hit, 0, 7); g.fill();
    }
  }

  function sing(g, o, f) {
    const { t } = f, { hit, level, on } = sung(o, t), come = popIn((t - o.opens + 0.5) / 0.5), s = o.size * (1 + 0.06 * level + 0.1 * hit), bars = voiceBars(f, o, 8), y = o.y - 8 * hit, dark = mix(o.color, INK, 0.28);
    if (t < o.opens - 0.5) return;
    for (const side of [-1, 1]) soundWaves(g, o, t, { x: o.x + side * s * 0.5, y: y - s * 0.4, angle: side > 0 ? -0.3 : Math.PI + 0.3, size: s * 1.9, color: o.color, wide: 0.5 });
    g.save(); g.translate(o.x, y); g.scale(s * come, s * come);
    bars.forEach((v, i) => {                                       // each arm lifts with its own frequency
      const side = (i - 3.5) / 3.5, lift = v * 1.1, ex = side * 1.75, ey = 1.5 - lift - 0.1 * Math.sin(t * 2 + i);
      g.strokeStyle = i % 2 ? o.color : dark; g.lineWidth = 0.27; g.beginPath(); g.moveTo(side * 0.6, 0.3); g.bezierCurveTo(side * 0.75, 1.15, side * 1.35, 1.6 - lift * 0.4, ex, ey); g.stroke();
      g.lineWidth = 0.17; g.beginPath(); g.moveTo(ex, ey); g.quadraticCurveTo(ex + side * 0.3, ey - 0.08, ex + side * 0.22, ey - 0.32); g.stroke();
    });
    g.fillStyle = orb(g, 0, -0.65, 1.35, o.color, 0.3); g.beginPath(); g.moveTo(-0.78, 0.5); g.bezierCurveTo(-1.35, -0.6, -0.8, -1.65, 0, -1.65); g.bezierCurveTo(0.8, -1.65, 1.35, -0.6, 0.78, 0.5); g.quadraticCurveTo(0, 0.85, -0.78, 0.5); g.fill();
    g.fillStyle = mix(o.color, '#ffffff', 0.35); for (const [x, yy, r] of [[-0.45, -1.15, 0.12], [-0.2, -1.36, 0.07], [0.5, -1.05, 0.09]]) { g.beginPath(); g.arc(x, yy, r, 0, 7); g.fill(); }
    const shut = on && level > 0.5 && hit < 0.3;
    for (const x of [-0.38, 0.38]) { if (shut) { g.strokeStyle = '#12222a'; g.lineWidth = 0.08; g.beginPath(); g.arc(x, -0.5, 0.18, 0.3, Math.PI - 0.3); g.stroke(); continue; } g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, -0.5, 0.25, 0, 7); g.fill(); g.fillStyle = '#12222a'; g.beginPath(); g.arc(x, -0.46, 0.14, 0, 7); g.fill(); }
    const open = on ? Math.max(level * 0.8, hit) : 0;
    g.fillStyle = '#12222a'; g.beginPath(); g.ellipse(0, 0.06 + 0.05 * open, 0.13 + 0.14 * open, 0.04 + 0.26 * open, 0, 0, 7); g.fill();
    g.restore();
  }

  function clam(g, d, y, t) {                                      // snaps open on the snare: there is a pearl inside
    const hit = t < d.opens ? 0 : struck(d.hits, t, 7), open = 0.12 + 0.85 * hit;
    g.save(); g.translate(d.x, y);
    const shell = (a, color) => { g.save(); g.rotate(a); g.fillStyle = color; g.strokeStyle = mix(DRUMS, INK, 0.35); g.lineWidth = 4; g.beginPath(); g.moveTo(-74, 0); g.bezierCurveTo(-66, -62, 66, -62, 74, 0); g.closePath(); g.fill(); g.stroke(); g.beginPath(); for (const x of [-38, -13, 13, 38]) { g.moveTo(x * 0.5, 0); g.lineTo(x, -42 + Math.abs(x) * 0.25); } g.stroke(); g.restore(); };
    g.translate(-60, 0); g.save(); g.translate(60, 0);
    g.scale(1, -0.55); shell(0, mix(DRUMS, CARD, 0.35)); g.restore();
    if (hit > 0.03) { g.fillStyle = CARD; g.beginPath(); g.arc(66, -16 - 26 * hit, 13 + 4 * hit, 0, 7); g.fill(); g.strokeStyle = DRUMS; g.lineWidth = 3; g.stroke(); }
    g.rotate(-open * 0.75); g.translate(60, 0); shell(0, mix(mix(DRUMS, SAND, 0.35), DRUMS, hit * 1.5));
    g.restore();
  }

  function crab(g, d, y, t) {                                      // clicks its claws on the hats
    const hit = t < d.opens ? 0 : struck(d.hits, t, 10), color = mix(mix(DRUMS, SAND, 0.25), DRUMS, hit * 1.6), hop = 10 * hit;
    g.save(); g.translate(d.x, y - 24 - hop); g.strokeStyle = g.fillStyle = color; g.lineWidth = 7;
    for (const s of [-1, 1]) {
      for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(s * 28, 6); g.lineTo(s * (46 + k * 5), 2 + k * 5); g.lineTo(s * (52 + k * 4), 22 + hop); g.stroke(); }
      g.beginPath(); g.moveTo(s * 32, -4); g.lineTo(s * 54, -26 - 14 * hit); g.stroke();
      g.save(); g.translate(s * 56, -34 - 16 * hit); g.scale(s, 1); const bite = 0.2 + 0.75 * hit; for (const a of [-bite, bite]) { g.save(); g.rotate(a - 0.6); g.beginPath(); g.ellipse(13, 0, 17, 8, 0, 0, 7); g.fill(); g.restore(); } g.restore();
    }
    g.beginPath(); g.ellipse(0, 0, 40, 25, 0, 0, 7); g.fill();
    for (const s of [-1, 1]) { g.lineWidth = 4; g.beginPath(); g.moveTo(s * 12, -18); g.lineTo(s * 13, -33); g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(s * 13, -36, 8, 0, 7); g.fill(); g.fillStyle = '#12222a'; g.beginPath(); g.arc(s * 13, -35, 4.5, 0, 7); g.fill(); g.fillStyle = color; }
    g.restore();
  }

  function submarine(g, x, y, t) {
    g.save(); g.translate(x, y); g.fillStyle = STEEL; g.strokeStyle = STEEL; g.lineWidth = 5;
    g.beginPath(); g.ellipse(0, 0, 37, 17, 0, 0, 7); g.fill(); g.fillRect(-9, -27, 20, 16); g.beginPath(); g.moveTo(4, -24); g.lineTo(4, -38); g.lineTo(15, -38); g.stroke();
    g.beginPath(); g.ellipse(-42, 0, 4, 13 * Math.abs(Math.sin(t * 12)) + 2, 0, 0, 7); g.fill();
    g.fillStyle = CARD; for (const dx of [-12, 5, 22]) { g.beginPath(); g.arc(dx, -2, 5, 0, 7); g.fill(); }
    g.restore();
  }

  SCENES.push({ id: 'aquarium', name: 'Fish tank', starts: 'dark', looks: LOOKS, prepare, draw });
})();
