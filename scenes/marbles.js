// MARBLE RUN: every stem is a tower of chimes, and every note is a marble.
// A chime is a pitch, so higher notes are higher up the tower. The marble comes down the middle and lands on its chime exactly
// on the note, dances there while the note sounds and shows its name, then drops into the jar. The jars fill up marble by
// marble, so at the end they hold the whole song. The kick opens the trapdoor, the snare swings the bell and the hats tick
// the cog. Vocals are a wind organ: it sings every word, and the air in each glass pipe lifts a ball to the height of its
// frequency. The big marble on the top rail rolls across once per song.

(() => {
  const LOOKS = {
    light: {                                                       // a birch wood toy
      PAPER: '#eef0e6', INK: '#2c322e', QUIET: '#646d63', CARD: '#ffffff', BOARD: '#e2e5d6', WOOD: '#d9b98a', EDGE: '#b08c5c', PEG: '#c3c8b6', GLASS: '#ffffff', STEEL: '#8f9a9c', DRUMS: '#b5531f',
      COLORS: ['#d9413f', '#2566ba', '#b26c00', '#1b8058', '#8548b2', '#0c7d90', '#c63d80', '#84552f'],
    },
    dark: {                                                        // brass on deep green
      PAPER: '#10201e', INK: '#f2f6ea', QUIET: '#98b0a6', CARD: '#fbfff4', BOARD: '#182c29', WOOD: '#8a6a3c', EDGE: '#5f4827', PEG: '#34504a', GLASS: '#9fd0c4', STEEL: '#7c9291', DRUMS: '#ffa860',
      COLORS: ['#ff7770', '#72b2ff', '#ffc14f', '#58dc9b', '#c89cff', '#43d3e0', '#ff90c4', '#e0b184'],
    },
  };
  let PAPER, INK, QUIET, CARD, BOARD, WOOD, EDGE, PEG, GLASS, STEEL, DRUMS, COLORS;
  const wear = look => { ({ PAPER, INK, QUIET, CARD, BOARD, WOOD, EDGE, PEG, GLASS, STEEL, DRUMS, COLORS } = tinted(LOOKS[look])); };
  const FONT = '"Gill Sans MT", "Trebuchet MS", "Segoe UI", system-ui, sans-serif', DARK = '#1d2422';
  const RAIL = 52, COME = 0.42, HOP = 0.2, JAR = 190;

  function prepare(song, w, h, look) {
    wear(look);
    const { midi, duration } = song, { lines: stems, drums, voice } = toLines(midi, COLORS.length), count = stems.length;
    const head = headerSize(count + !!voice + !!drums.length), view = viewOf(head, w, h);
    const floor = view.h - (drums.length ? 185 : 40), top = floor - JAR, places = count + !!voice, wide = Math.min(400, (w - 70) / Math.max(1, places)), left = (w - wide * places) / 2, slot = voice ? Math.floor(count / 2) : -1;

    const lines = stems.map((stem, i) => {
      const line = { ...spreadPitches(stem, stems, { high: RAIL + 95, low: top - 62 }), color: COLORS[stem.tint], x: left + wide * (i + (voice && i >= slot ? 1 : 0) + 0.5), opens: stem.notes[0].start, board: boardOf(stem.notes) };
      const gap = line.ys.length > 1 ? Math.min(...line.ys.slice(1).map((y, k) => line.ys[k] - y)) : 60;
      line.r = clamp(wide * 0.065, 11, 17); line.lane = line.r * 1.7;
      line.gap = gap; line.long = clamp(wide / 2 - line.lane - 9, 34, 140); line.tall = clamp(gap * 1.35, 15, 36);
      line.spots = spotsOf(line);
      for (const s of line.spots) { s.side = s.k % 2 ? 1 : -1; s.x = line.x + s.side * (line.lane + line.long / 2); }
      line.drops = stem.notes.map((note, n) => ({ note, n, src: cameFrom(note) === null ? null : line.spots[line.at.get(note.from)], spot: line.spots[line.at.get(note.pitch)], t: note.start, end: Math.max(note.end, note.start + 0.12) }));
      for (const d of line.drops) { d.fall = HOP + Math.sqrt(Math.max(40, top - d.spot.y) / 3200); d.lands = d.end + d.fall; }
      line.longest = line.drops.reduce((m, d) => Math.max(m, d.lands - d.t), 0);
      // The jar: a few big marbles, never more than half full, so one stands for several notes in a busy song
      const W = Math.min(wide - 18, 300), H = JAR - 26, fits = r => { const across = Math.floor(W / (2 * r)); return across * Math.floor(H / (1.8 * r)); };
      let r = 24; while (r > 20 && fits(r) * 0.5 < line.drops.length) r -= 0.5;
      const all = line.drops.length, share = Math.min(1, Math.max(1, Math.floor(fits(r) * 0.5)) / all), across = Math.floor(W / (2 * r)), next = chance(stem.tint + 2);
      const landed = line.drops.map(d => Math.min(d.lands, duration - 0.04)).sort((a, b) => a - b).filter((_, n) => Math.floor((n + 1) * share) > Math.floor(n * share) || all === 1);
      line.jar = { W, r, pile: landed.map((t, n) => { const row = Math.floor(n / across), k = n % across, col = row % 2 ? across - 1 - k : k; return { t, x: line.x - across * r + r + col * 2 * r + (row % 2 ? r * 0.35 : -r * 0.35) + (next() - 0.5) * r * 0.25, y: floor - 12 - r - row * r * 1.8, shade: next() }; }) };
      return line;
    });

    const organ = voice && { ...voice, color: COLORS[voice.tint], x: count ? left + wide * (slot + 0.5) : w / 2, wide: Math.min(wide - 22, count ? 250 : 380), top: count ? RAIL + 130 : RAIL + 200, bottom: top - 130 };
    const kit = Object.fromEntries(drumKit(drums).map(d => [d.name, d])), keys = [...lines, ...extraKeys(midi, voice, drums, COLORS, DRUMS)];
    const pegs = painted(w + 400, view.h + 400, c => { for (const [color, off] of [[mix(BOARD, '#000000', 0.22), 3], [PEG, 0]]) { c.fillStyle = color; for (let y = 20; y < view.h + 400; y += 46) for (let x = 20; x < w + 400; x += 46) { c.beginPath(); c.arc(x + off * 0.6, y + off, 3.4, 0, 7); c.fill(); } } });
    const camera = planCamera({
      view, bars: midi.bars, duration, home: [w / 2, view.h / 2, 1],
      grow: [...lines.flatMap(l => l.spots.map(s => ({ t: s.opens, box: [s.x - 120, s.y - 110, s.x + 120, s.y + 110] }))), { t: 0, box: [150, top - 160, w - 150, view.h - 20] }, ...(organ ? [{ t: organ.opens, box: [organ.x - 140, organ.top, organ.x + 140, organ.bottom + 120] }] : [])],
      targets: [...rideAlong(lines), ...stayPut(voice, organ?.x, organ && (organ.top + organ.bottom) / 2 + 100)],
    });
    return { view, head, keys, lines, organ, kit, floor, top, pegs, camera, beats: beatsOf(midi) };
  }

  function marble(g, x, y, r, color) {
    g.fillStyle = orb(g, x, y, r, color, 0.36); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = mix(color, '#ffffff', 0.75); g.beginPath(); g.arc(x - r * 0.32, y - r * 0.36, r * 0.27, 0, 7); g.fill();
  }

  function draw(g, w, h, f, m) {
    wear(f.look);
    const { t } = f, { view, kit, floor, top } = m, cam = cameraAt(m.camera, f.camera, t, m.beats);
    g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
    g.save();
    g.translate(view.x + view.w / 2, view.y + view.h / 2);
    g.rotate(cam.turn); g.scale(cam.zoom, cam.zoom); g.translate(-cam.x, -cam.y);
    g.lineCap = g.lineJoin = 'round';

    g.fillStyle = BOARD; g.fillRect(-700, -900, w + 1400, view.h + 2400); haze(g, w * 0.3, view.h * 0.25, 900, 1000, CARD, shine(PAPER) > 0.4 ? 0.6 : 0.09); g.globalAlpha = 0.45; g.drawImage(m.pegs, -200, -200); g.globalAlpha = 1;
    const rail = x => RAIL + 5 * Math.sin(x * 0.012), bx = lerp(60, w - 60, t / f.duration * stays(t)), R = 22;      // once across per song
    g.strokeStyle = EDGE; g.lineWidth = 9; g.beginPath(); for (let x = -700; x <= w + 700; x += 20) g.lineTo(x, rail(x)); g.stroke();
    softSpot(g, bx + 14, rail(bx) + 10, R * 1.3, R, 0.3); marble(g, bx, rail(bx) - R - 4, R, STEEL);
    const turn = bx / R; g.fillStyle = mix(STEEL, DARK, 0.45); for (const a of [0, 2.1, 4.2]) { g.beginPath(); g.arc(bx + R * 0.58 * Math.cos(turn + a), rail(bx) - R - 4 + R * 0.58 * Math.sin(turn + a), 3.6, 0, 7); g.fill(); }

    spotlight(g, m.lines, line => tower(g, line, t, top));
    if (m.organ) spotlight(g, [m.organ], s => sing(g, s, f, top, floor));
    spotlight(g, m.lines, line => jar(g, line, t, top, floor));
    const below = g.createLinearGradient(0, floor + 20, 0, floor + 90); below.addColorStop(0, '#00000044'); below.addColorStop(1, '#00000000'); g.fillStyle = below; g.fillRect(-700, floor + 20, w + 1400, 70);
    g.fillStyle = lit(g, floor, floor + 18, WOOD, 0.2); g.fillRect(-700, floor, w + 1400, 16); g.fillStyle = EDGE; g.fillRect(-700, floor + 16, w + 1400, 7);
    if (kit.Kick) trapdoor(g, w * 0.2, floor + 23, kit.Kick, t);
    if (kit.Snare) bell(g, w / 2, floor + 23, kit.Snare, t);
    if (kit.Hat) cog(g, w * 0.83, floor + 100, kit.Hat, t);

    for (const line of m.lines) glides(g, line, t, between(line, s => [s.x - s.side * line.long * 0.22, s.y - Math.max(line.tall, 34) / 2 - line.r]), { wide: 12 });
    spotlight(g, m.lines, line => { for (let i = countUntil(line.drops, t + COME + 0.25, 't') - 1; i >= 0 && t - line.drops[i].t < line.longest; i--) rolling(g, line, line.drops[i], t, top); });
    g.restore();
    drawHeader(g, w, f, { ...m.head, keys: m.keys, ink: INK, quiet: QUIET, paper: PAPER, font: FONT,                    // a wooden toy box
      type: { title: `700 76px "Berlin Sans FB", "Berlin Sans FB Demi", ${FONT}`, side: `500 38px ${FONT}`, mark: MARKS.marble, ink: f.look === 'dark' ? '#e8c47e' : '#7d5a2c' } });
  }

  function tower(g, line, t, top) {
    const { x, lane, long } = line;
    g.save(); g.translate(9, 13); g.globalAlpha = 0.15; g.strokeStyle = '#000000'; g.lineWidth = 11; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(x + s * (lane + 4), RAIL + 34); g.lineTo(x + s * (lane + 4), top + 6); } g.stroke(); g.restore();      // everything stands a little off the board
    g.strokeStyle = WOOD; g.lineWidth = 8; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(x + s * (lane + 4), RAIL + 34); g.lineTo(x + s * (lane + 4), top + 6); } g.stroke();
    g.strokeStyle = '#ffffff'; g.globalAlpha = 0.3; g.lineWidth = 2; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(x + s * (lane + 4) - 2, RAIL + 34); g.lineTo(x + s * (lane + 4) - 2, top + 6); } g.stroke(); g.globalAlpha = 1;
    g.fillStyle = litX(g, x - lane - 22, x + lane + 22, EDGE, 0.25); g.beginPath(); g.moveTo(x - lane - 22, RAIL + 14); g.lineTo(x + lane + 22, RAIL + 14); g.lineTo(x + lane + 8, RAIL + 40); g.lineTo(x - lane - 8, RAIL + 40); g.closePath(); g.fill();
    const now = s => { const v = t >= s.opens && s.visits[countUntil(s.visits, t, 't') - 1]; return v ? notePulse(v.note, t) : null; };
    for (const wanted of [false, true]) for (const s of line.spots) {
      const pulse = now(s), swell = pulse ? pulse.swell : 0, busy = swell > 0.02; if (busy !== wanted) continue;
      const loud = busy && line.energy ? line.energy(t) : 0, W = Math.max(long, busy ? 58 : 0) * (1 + 0.14 * swell), H = busy ? Math.max(line.tall, Math.min(34, line.gap * 1.55)) * (1 + 0.2 * swell) : line.tall, shake = busy ? 3.5 * swell * (1 + loud) * Math.sin(t * 75) : 0;
      if (pulse && pulse.ring < 1) { const more = 18 * easeOut(pulse.ring); g.globalAlpha = (1 - pulse.ring) ** 1.5; g.strokeStyle = line.color; g.lineWidth = 8 * (1 - pulse.ring) + 1; g.beginPath(); g.roundRect(s.x - long / 2 - more, s.y - line.tall / 2 - more, long + more * 2, line.tall + more * 2, 10 + more); g.stroke(); g.globalAlpha = 1; }
      g.save(); g.translate(s.x, s.y + shake); g.rotate(-s.side * 0.06); { const k = Math.max(0.001, popIn(clamp((t - 0.04 * s.k) / 0.6, 0, 1)) * stays(t)); if (k !== 1) g.scale(k, k); }      // the chimes are put up first
      softSpot(g, 9, H * 0.5 + 5, W * 0.6, H * 0.75, pulse ? busy ? 0.5 : 0.22 : 0.14);
      g.fillStyle = lit(g, -H / 2, H / 2, pulse ? busy ? line.color : mix(line.color, BOARD, 0.55) : mix(BOARD, line.color, 0.2), 0.24);      // chimes that are not playing are pale
      g.beginPath(); g.roundRect(-W / 2, -H / 2, W, H, Math.min(10, H * 0.3)); g.fill();
      const size = Math.min(H * 0.78, 34);
      if (busy && size > 13) { g.fillStyle = wordsOn(line.color, CARD, DARK); g.font = `700 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.name, 0, size * 0.06); }
      g.restore();
    }
  }

  // Down the middle, on to the chime exactly on the note, and off again into the jar
  function rolling(g, line, d, t, top) {
    const { spot: s } = d, r = line.r * weight(d.note, 0.4, 0.3) * stays(t), since = t - d.t + (d.src ? early(d.note) : 0), hit = Math.max(0, t - d.t), free = t - d.end, on = s => [s.x - s.side * line.long * 0.22, s.y - Math.max(line.tall, 34) / 2 - r - 2], seat = on(s), first = d.src ? on(d.src) : seat, reach = line.lane - r;      // a glide lands on the other chime and leaps over
    let x, y;
    if (since < -COME) return;
    if (since < -HOP) { const k = 1 + (since + HOP) / (COME - HOP), from = RAIL + 30, to = first[1] - 34; x = line.x; y = lerp(Math.max(from, to - 170), to, k * k); }
    else if (since < 0) { const k = 1 + since / HOP; x = lerp(line.x, first[0], k); y = lerp(first[1] - 34, first[1], k * k); }
    else if (d.src && glideAt(d.note, t).k < 1) { const { k } = glideAt(d.note, t); x = lerp(first[0], seat[0], k); y = lerp(first[1], seat[1], k) - 46 * Math.sin(Math.PI * k); }
    else if (free <= 0) { x = seat[0]; y = seat[1] - 20 * Math.abs(Math.sin(hit * 9)) * Math.exp(-hit * 2.5) - 5 * Math.abs(Math.sin(hit * 13)); }
    else if (free < HOP) { const k = free / HOP; x = lerp(seat[0], line.x + reach * 0.3 * s.side, k); y = seat[1] - 36 * Math.sin(Math.PI * k * 0.75); }
    else { const k = (free - HOP) / (d.fall - HOP); if (k >= 1) return; x = line.x + reach * 0.3 * s.side; y = lerp(seat[1] - 25, top + 16, k * k); }
    marble(g, x, y, r, since < 0 || free > 0 ? line.color : mix(line.color, '#ffffff', 0.25));
  }

  function jar(g, line, t, top, floor) {
    const { W, pile } = line.jar, r = line.jar.r * stays(t), { x, color } = line, n = countUntil(pile, t, 't'), L = x - W / 2 - 5, full = W + 10;
    g.fillStyle = GLASS; g.globalAlpha = 0.16; g.beginPath(); g.roundRect(L, top + 8, full, floor - top - 8, [8, 8, 20, 20]); g.fill(); g.globalAlpha = 1;
    for (const part of [0, 1]) {                                   // two shades, so the marbles stay apart
      g.fillStyle = part ? color : mix(color, DARK, 0.16); g.beginPath();
      for (let i = 0; i < n; i++) { const p = pile[i]; if (p.shade > 0.5 !== !!part) continue; const k = i > n - 12 ? popIn((t - p.t) / 0.18 + 0.4) : 1, y = p.y; g.moveTo(p.x + r * k * 0.95, y); g.arc(p.x, y, r * k * 0.95, 0, 7); }
      g.fill();
    }
    g.fillStyle = mix(color, '#ffffff', 0.6); g.beginPath(); for (let i = 0; i < n; i++) { const p = pile[i]; g.moveTo(p.x - r * 0.1, p.y - r * 0.35); g.arc(p.x - r * 0.3, p.y - r * 0.35, r * 0.2, 0, 7); } g.fill();
    for (let i = 0; i < n; i++) gloss(g, pile[i].x, pile[i].y, r * 0.95, 0.6);
    const round = g.createLinearGradient(L, 0, L + full, 0); for (const [at, c] of [[0, '#00000030'], [0.12, '#ffffff2e'], [0.35, '#ffffff00'], [0.75, '#00000000'], [1, '#00000048']]) round.addColorStop(at, c); g.fillStyle = round; g.beginPath(); g.roundRect(L, top + 8, full, floor - top - 8, [8, 8, 20, 20]); g.fill();      // the jar is round
    g.strokeStyle = mix(GLASS, STEEL, 0.55); g.lineWidth = 5; g.beginPath(); g.roundRect(L, top + 8, full, floor - top - 8, [8, 8, 20, 20]); g.stroke();
    g.strokeStyle = CARD; g.globalAlpha = 0.55; g.lineWidth = 6; g.beginPath(); g.moveTo(L + 14, top + 34); g.lineTo(L + 14, floor - 46); g.stroke(); g.globalAlpha = 1;
  }

  function sing(g, o, f, top, floor) {
    const { t } = f, { hit, level, ring, on } = sung(o, t), { x, wide } = o, loud = on ? Math.max(level * 0.8, hit) : 0, pipes = wide > 190 ? 7 : 5, gap = wide / pipes, bars = voiceBars(f, o, pipes), box = { x: x - wide / 2 - 4, y: o.bottom, w: wide + 8, h: floor - o.bottom };
    const tubeW = gap - 8, r = tubeW * 0.4, lit = t >= o.opens;
    for (let i = 0; i < pipes; i++) {                              // low frequencies on the left
      const px = x - wide / 2 + gap * (i + 0.5), high = o.top + 60 * Math.abs(i - (pipes - 1) / 2) / pipes * 2, y = lerp(o.bottom - r - 8, high + r + 14, bars[i]) + 2 * Math.sin(t * 9 + i * 2);
      g.fillStyle = GLASS; g.globalAlpha = 0.16; g.beginPath(); g.roundRect(px - tubeW / 2, high, tubeW, o.bottom - high, [tubeW / 2, tubeW / 2, 0, 0]); g.fill();
      g.fillStyle = o.color; g.globalAlpha = 0.12 + 0.3 * bars[i]; g.beginPath(); g.roundRect(px - tubeW / 2 + 4, y, tubeW - 8, o.bottom - y, 4); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = mix(GLASS, STEEL, 0.55); g.lineWidth = 4; g.beginPath(); g.roundRect(px - tubeW / 2, high, tubeW, o.bottom - high, [tubeW / 2, tubeW / 2, 0, 0]); g.stroke();
      marble(g, px, y, r, lit ? o.color : mix(BOARD, o.color, 0.35));
    }
    if (ring < 1) { const more = 40 * easeOut(ring); g.globalAlpha = (1 - ring) ** 1.5; g.strokeStyle = o.color; g.lineWidth = 10 * (1 - ring) + 1; g.beginPath(); g.roundRect(box.x - more, box.y - more, box.w + more * 2, box.h + more * 2, 18 + more); g.stroke(); g.globalAlpha = 1; }
    boxShadow(g, box.x, box.y, box.w, box.h, 18, 12, 26, 0.36); g.fillStyle = litX(g, box.x, box.x + box.w, WOOD, 0.2); g.strokeStyle = EDGE; g.lineWidth = 6; g.beginPath(); g.roundRect(box.x, box.y, box.w, box.h, 18); g.fill(); g.stroke();
    const s = Math.min(wide / 2, 130), cy = box.y + box.h * 0.46, mouth = s * (0.12 + 0.36 * loud);
    g.fillStyle = g.strokeStyle = DARK; g.lineWidth = s * 0.06;
    for (const d of [-1, 1]) { g.beginPath(); if (on && level > 0.5 && hit < 0.3) { g.arc(x + d * s * 0.44, cy - s * 0.4, s * 0.13, Math.PI + 0.3, -0.3); g.stroke(); } else { g.ellipse(x + d * s * 0.44, cy - s * 0.45, s * 0.09, s * 0.13, 0, 0, 7); g.fill(); } }
    g.fillStyle = mix(WOOD, o.color, lit ? 1 : 0.4); g.beginPath(); g.ellipse(x, cy + s * 0.25, s * 0.5 + mouth * 0.25, mouth + s * 0.16, 0, 0, 7); g.fill();
    g.fillStyle = DARK; g.beginPath(); g.ellipse(x, cy + s * 0.25, s * 0.34 + mouth * 0.2, mouth, 0, 0, 7); g.fill();
  }

  function trapdoor(g, x, y, d, t) {                               // swings open on the kick and lets a steel ball through
    const hit = t < d.opens ? 0 : struck(d.hits, t, 6), open = 1.35 * Math.min(1, hit * 1.5), last = d.hits[countUntil(d.hits, t, 't') - 1], since = last ? t - last.t : 9, W = 112;
    g.fillStyle = mix(BOARD, DARK, 0.28); g.beginPath(); g.roundRect(x - W - 22, y, W * 2 + 44, 142, [0, 0, 24, 24]); g.fill();
    if (since < 0.42) marble(g, x, y + 12 + 640 * since * since, 27 * Math.min(1, (0.42 - since) * 9), mix(DRUMS, '#ffffff', 0.15));
    for (const s of [-1, 1]) { g.save(); g.translate(x + s * W, y + 10); g.rotate(-s * open); g.fillStyle = mix(mix(DRUMS, WOOD, 0.35), DRUMS, hit * 1.5); g.beginPath(); g.roundRect(s > 0 ? -W + 2 : 0, -9, W - 2, 19, 5); g.fill(); g.restore(); g.fillStyle = STEEL; g.beginPath(); g.arc(x + s * W, y + 10, 11, 0, 7); g.fill(); }
  }

  function bell(g, x, y, d, t) {                                   // swings on the snare
    const last = d.hits[countUntil(d.hits, t, 't') - 1], since = last ? t - last.t : 9, hit = t < d.opens ? 0 : struck(d.hits, t, 7), a = 0.42 * Math.exp(-since * 4) * Math.cos(since * 18) + 0.03 * Math.sin(t * 2);
    if (hit > 0.04) { g.strokeStyle = DRUMS; g.lineWidth = 7; g.globalAlpha = Math.min(1, hit); for (const s of [0, Math.PI]) for (const r of [82, 104]) { g.beginPath(); g.arc(x, y + 66, r + 22 * (1 - hit), s - 0.42, s + 0.42); g.stroke(); } g.globalAlpha = 1; }
    g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = STEEL; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 24); g.stroke();
    g.fillStyle = STEEL; g.beginPath(); g.arc(-a * 45, 112, 13, 0, 7); g.fill();
    softSpot(g, 14, 82, 74, 66, 0.3); g.fillStyle = litX(g, -56, 56, mix(mix(DRUMS, WOOD, 0.35), DRUMS, hit * 1.5), 0.34); g.beginPath(); g.moveTo(-56, 108); g.bezierCurveTo(-34, 88, -42, 20, 0, 20); g.bezierCurveTo(42, 20, 34, 88, 56, 108); g.closePath(); g.fill(); g.beginPath(); g.roundRect(-60, 98, 120, 14, 7); g.fill();
    g.restore();
  }

  function cog(g, x, y, d, t) {                                    // one tooth further on every hat
    const n = countUntil(d.hits, t, 't'), last = d.hits[n - 1], step = last ? easeOut((t - last.t) / 0.09) : 0, hit = t < d.opens ? 0 : struck(d.hits, t, 10), teeth = 10, a = (Math.max(0, n - 1) + step) * Math.PI * 2 / teeth;
    g.save(); g.translate(x, y); softSpot(g, 11, 17, 86, 84, 0.42); g.scale(1 + 0.12 * hit, 1 + 0.12 * hit); g.save(); g.rotate(a);
    g.fillStyle = mix(mix(DRUMS, WOOD, 0.35), DRUMS, hit * 1.6); g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fill();
    for (let i = 0; i < teeth; i++) { g.save(); g.rotate(i * Math.PI * 2 / teeth); g.beginPath(); g.roundRect(-9, -66, 18, 24, 4); g.fill(); g.restore(); }
    g.fillStyle = BOARD; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(29 * Math.cos(i * 1.2566), 29 * Math.sin(i * 1.2566), 8.5, 0, 7); g.fill(); }
    g.restore(); g.fillStyle = STEEL; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); g.restore();
  }

  SCENES.push({ id: 'marbles', name: 'Marble run', starts: 'light', looks: LOOKS, prepare, draw });
})();
