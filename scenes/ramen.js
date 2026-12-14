// RAMEN KITCHEN: every stem is a cook, and its notes are ingredients.
// The cook throws the ingredient up so that it hangs in the air exactly on the note, at the height of its pitch: higher notes
// fly higher. It shows its name while the note sounds, then drops into the bowl. The first time a pitch lands, it stays on
// the soup as a topping, so by the end the whole bowl is dressed. Low stems are big cooks. The kick is the cleaver, the
// snare the lid of the pot and the hats a pair of chopsticks on the rim. Vocals are a paper lantern that sings every word,
// with a rib for each frequency. The clock on the wall goes round once per song.

(() => {
  const LOOKS = {
    light: {                                                       // lunch time
      PAPER: '#f8ecd8', INK: '#3b2620', QUIET: '#7a5c4e', CARD: '#fffaf0', WALL: '#f1dcbd', TILE: '#e6c9a2', WOOD: '#c98e5a', EDGE: '#a66d40', BOWL: '#33415f', RIM: '#f7f0e2', SOUP: '#e6a54e', NOODLE: '#f8dc9a', STEEL: '#9aa3a8', SHIRT: '#fffaf0', DRUMS: '#9c4f1d',
      COLORS: ['#d8423a', '#2463b5', '#b56a00', '#1d7f52', '#8446ad', '#0d7b8d', '#c53c7d', '#805230'],
    },
    dark: {                                                        // the stall at night
      PAPER: '#1b1218', INK: '#fdf1e0', QUIET: '#bb9d93', CARD: '#fff7e8', WALL: '#2a1b23', TILE: '#39252e', WOOD: '#6e3f2c', EDGE: '#4b2a20', BOWL: '#b63a35', RIM: '#f5e6cd', SOUP: '#c9803a', NOODLE: '#efce86', STEEL: '#7d848f', SHIRT: '#efe2d2', DRUMS: '#ffab61',
      COLORS: ['#ff7567', '#70b0ff', '#ffbd4a', '#5bd898', '#c798ff', '#45d0dc', '#ff8dc0', '#dfae80'],
    },
  };
  let PAPER, INK, QUIET, CARD, WALL, TILE, WOOD, EDGE, BOWL, RIM, SOUP, NOODLE, STEEL, SHIRT, DRUMS, COLORS;
  const wear = look => { ({ PAPER, INK, QUIET, CARD, WALL, TILE, WOOD, EDGE, BOWL, RIM, SOUP, NOODLE, STEEL, SHIRT, DRUMS, COLORS } = tinted(LOOKS[look])); };
  const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif', DARK = '#2b1a17';
  const SKINS = ['#f0c39b', '#c98d62', '#f5d2b0', '#8f5d40', '#e2ac80', '#a87350', '#f2c8a4', '#6f4632'], HAIR = ['#3a2620', '#231a1c', '#8a5430', '#1f1a1d', '#55352a', '#2a1f22', '#b9853f', '#1d1719'];
  const HATS = ['band', 'toque', 'scarf', 'cap', 'toque', 'band', 'cap', 'scarf'];
  const TOSS = 0.32, DROP = 0.4;

  function prepare(song, w, h, look) {
    wear(look);
    const { midi, duration } = song, { lines: stems, drums, voice } = toLines(midi, COLORS.length), count = stems.length;
    const head = headerSize(count + !!voice + !!drums.length), view = viewOf(head, w, h), back = view.h - 400;
    const places = count + !!voice, wide = (w - 80) / Math.max(1, places), base = clamp(wide * 0.4, 50, 100), slot = voice ? Math.floor(count / 2) : -1;
    const centre = s => s.notes.reduce((sum, n) => sum + n.pitch, 0) / s.notes.length, order = [...stems].sort((a, b) => centre(b) - centre(a));
    const bowl = { x: w / 2, y: view.h - 262, rx: 292, ry: 84 };

    const lines = stems.map((stem, i) => {
      const rank = order.indexOf(stem), line = { ...spreadPitches(stem, stems, { high: 100, low: back - base * 2.7 - 50 }), color: COLORS[stem.tint], kind: stem.tint, size: base * (count > 1 ? lerp(0.9, 1.1, rank / (count - 1)) : 1), opens: stem.notes[0].start, board: boardOf(stem.notes) };
      line.x = 40 + wide * (i + (voice && i >= slot ? 1 : 0) + 0.5);
      line.r = clamp(wide * 0.17, 27, 42);
      line.spots = spotsOf(line);
      for (const s of line.spots) s.x = line.x + (s.k % 3 - 1) * Math.min(wide * 0.27, 74);      // neighbours do not cover each other
      line.throws = stem.notes.map((note, n) => { const s = line.spots[line.at.get(note.pitch)]; return { note, spot: s, src: cameFrom(note) === null ? null : line.spots[line.at.get(note.from)], t: note.start, end: Math.max(note.end, note.start + 0.15), spin: n % 2 ? 1 : -1 }; });
      line.longest = line.throws.reduce((m, p) => Math.max(m, p.end - p.t), 0) + DROP + 0.1;
      return line;
    });
    // Toppings: a few per stem, side by side. More would only be a heap, so further pitches land on the ones that are there
    const most = Math.max(1, Math.floor(9 / Math.max(1, count))), total = lines.reduce((s, l) => s + Math.min(most, l.spots.length), 0), seats = Array.from({ length: total }, (_, i) => { const r = 0.84 * Math.sqrt((i + 0.6) / total), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a)]; }).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
    const size = clamp(215 / Math.sqrt(total + 2), 25, 40), toppings = [];
    for (const line of lines) { const own = [...line.spots].sort((a, b) => a.opens - b.opens).slice(0, most), home = s => own.includes(s) ? s : own[s.k % own.length]; for (const s of own) {
      const [sx, sy] = seats[toppings.length], first = line.throws.find(p => p.spot === s);
      s.seat = { line, s, x: bowl.x + sx * bowl.rx, y: bowl.y + sy * bowl.ry, r: size, t: Math.min(first.end + DROP, Math.max(first.t + 0.05, duration - 0.15)), lands: line.throws.filter(p => home(p.spot) === s).map(p => ({ t: p.end + DROP })).sort((a, b) => a.t - b.t) };
      toppings.push(s.seat);
    } for (const s of line.spots) s.seat = home(s).seat; }
    toppings.sort((a, b) => a.y - b.y);

    const lantern = voice && { ...voice, color: COLORS[voice.tint], x: count ? 40 + wide * (slot + 0.5) : w / 2, y: count ? back * 0.45 : back * 0.5, rx: clamp(wide * 0.42, 62, count ? 130 : 220) };
    if (lantern) lantern.ry = Math.min(lantern.rx * 1.35, back * 0.38);
    const kit = Object.fromEntries(drumKit(drums).map(d => [d.name, d])), next = chance(4);
    const noodles = Array.from({ length: 26 }, () => { const a = next() * 7, r = Math.sqrt(next()) * 0.7; return [r * Math.cos(a), r * Math.sin(a), 0.12 + 0.2 * next(), next() * 6]; });
    const keys = [...lines, ...extraKeys(midi, voice, drums, COLORS, DRUMS)];
    const camera = planCamera({
      view, bars: midi.bars, duration, home: [w / 2, view.h / 2, 1],
      grow: [...lines.flatMap(l => l.spots.map(s => ({ t: s.opens, box: [s.x - 120, s.y - 120, s.x + 120, s.y + 120] }))), { t: 0, box: [160, back - 180, w - 160, view.h - 40] }, ...(lantern ? [{ t: lantern.opens, box: [lantern.x - 140, lantern.y - lantern.ry - 60, lantern.x + 140, lantern.y + lantern.ry + 60] }] : [])],
      targets: [...rideAlong(lines, s => [lerp(s.x, s.seat.line.x, 0.3), lerp(s.y, back - 60, 0.12)]), ...stayPut(voice, lantern?.x, lantern?.y)],
    });
    return { view, head, keys, lines, toppings, lantern, kit, bowl, back, noodles, counter: painted(w + 400, 700, c => { c.fillStyle = WOOD; c.fillRect(0, 0, w + 400, 700); c.globalAlpha = 0.5; c.fillStyle = c.createPattern(speckle(240, 260, EDGE, 1.8, 3), 'repeat'); c.fillRect(0, 0, w + 400, 700); }), camera, beats: beatsOf(midi) };
  }

  function draw(g, w, h, f, m) {
    wear(f.look);
    const { t } = f, { view, back, kit, bowl } = m, cam = cameraAt(m.camera, f.camera, t, m.beats), strike = (name, speed) => kit[name] && t >= kit[name].opens ? struck(kit[name].hits, t, speed) : 0;
    g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
    g.save();
    g.translate(view.x + view.w / 2, view.y + view.h / 2);
    g.rotate(cam.turn); g.scale(cam.zoom, cam.zoom); g.translate(-cam.x, -cam.y);
    g.lineCap = g.lineJoin = 'round';

    g.fillStyle = WALL; g.fillRect(-700, -900, w + 1400, back + 900);      // the wall and its tiles
    g.strokeStyle = TILE; g.lineWidth = 4; g.beginPath();
    for (let y = back - 90; y > back - 400; y -= 90) { g.moveTo(-700, y); g.lineTo(w + 700, y); }
    for (let row = 0; row < 4; row++) for (let x = -700 + row % 2 * 45; x < w + 700; x += 90) { g.moveTo(x, back - row * 90); g.lineTo(x, back - row * 90 - 90); }
    g.stroke();
    haze(g, w * 0.42, back * 0.42, 820, back * 0.85, CARD, shine(PAPER) > 0.4 ? 0.5 : 0.1);      // lamplight on the wall
    clock(g, w / 2, 90, t, f.duration, !!m.lantern, w);

    if (m.lantern) spotlight(g, [m.lantern], s => sing(g, s, f));
    for (const line of m.lines) softSpot(g, line.x + line.size * 0.4, back - line.size * 0.95, line.size * 1.25, line.size * 1.75, 0.34 * easeOut(t / 0.8) * stays(t) * beside(line.part));      // they stand in front of the wall
    spotlight(g, m.lines, line => cook(g, line, t, back));
    g.fillStyle = WOOD; g.fillRect(-700, back, w + 1400, 2400);    // the counter
    g.drawImage(m.counter, -200, back);
    const top = g.createLinearGradient(0, back, 0, back + 420); top.addColorStop(0, '#00000052'); top.addColorStop(0.2, '#00000000'); top.addColorStop(0.45, '#ffffff14'); top.addColorStop(1, '#00000030'); g.fillStyle = top; g.fillRect(-700, back, w + 1400, 2400);
    g.fillStyle = EDGE; g.fillRect(-700, back, w + 1400, 12);
    for (const [on, x] of [[kit.Kick, 130], [kit.Snare, w - 110]]) if (on) softSpot(g, x, back + 262, 128, 24, 0.5);

    if (kit.Kick) cleaver(g, 122, back + 225, strike('Kick', 8));
    if (kit.Snare) pot(g, w - 118, back + 235, strike('Snare', 7), t);
    soup(g, m, t);
    if (kit.Hat) chopsticks(g, bowl.x + bowl.rx - 30, bowl.y - 24, strike('Hat', 11));

    for (const line of m.lines) glides(g, line, t, (from, n) => { const p = line.throws.find(p => p.note === n); return p?.src ? [[p.src.x, p.src.y], [(p.src.x + p.spot.x) / 2, (p.src.y + p.spot.y) / 2], [p.spot.x, p.spot.y]] : null; });
    spotlight(g, [false, true].flatMap(wanted => m.lines.map(line => ({ line, wanted }))), ({ line, wanted }) => { for (let i = countUntil(line.throws, t + TOSS + 0.25, 't') - 1; i >= 0 && t - line.throws[i].t < line.longest; i--) {
      const p = line.throws[i], sounding = t >= p.t && t < p.end;
      if (sounding === wanted) flying(g, line, p, t, back);
    } });
    g.restore();
    drawHeader(g, w, f, { ...m.head, keys: m.keys, ink: INK, quiet: QUIET, paper: PAPER, font: FONT,                    // painted by hand, like the shop's sign
      type: { title: `700 62px "Segoe Print", ${FONT}`, credit: `400 32px "Segoe Print", ${FONT}`, side: `400 36px ${FONT}`, ink: f.look === 'dark' ? '#ff9a7a' : '#a8322a' } });
  }

  // One kind of ingredient per colour, drawn around 0,0 with radius 1
  function ingredient(g, kind, color) {
    const pale = mix(color, '#ffffff', 0.5), deep = mix(color, DARK, 0.3);
    const disc = (r, c, x = 0, y = 0, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); };
    const petals = (n, r, deepness) => { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, d = r * (1 - deepness * (0.5 - 0.5 * Math.cos(a * n))); g.lineTo(d * Math.cos(a), d * Math.sin(a)); } g.closePath(); };
    if (kind === 0) { g.fillStyle = color; petals(10, 1.08, 0.13); g.fill(); g.strokeStyle = pale; g.lineWidth = 0.09; g.beginPath(); g.arc(0, 0, 0.82, 0.4, 5.6); g.stroke(); }      // fish cake
    if (kind === 1) { disc(0.92, deep, 0, 0, 1.08); disc(0.84, color, 0, 0, 1); g.strokeStyle = pale; g.lineWidth = 0.08; g.beginPath(); g.ellipse(0, 0, 0.66, 0.8, 0, 3.4, 4.6); g.stroke(); }      // egg
    if (kind === 2) { g.fillStyle = color; petals(5, 1.12, 0.3); g.fill(); g.strokeStyle = deep; g.lineWidth = 0.07; for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * Math.PI * 2; g.beginPath(); g.moveTo(0.62 * Math.cos(a), 0.62 * Math.sin(a)); g.lineTo(0.76 * Math.cos(a), 0.76 * Math.sin(a)); g.stroke(); } }      // carrot flower
    if (kind === 3) { disc(1, deep); disc(0.86, color); g.strokeStyle = pale; g.lineWidth = 0.07; g.beginPath(); g.arc(0, 0, 0.73, 0, 7); g.stroke(); }      // spring onion
    if (kind === 4) { g.fillStyle = pale; g.beginPath(); g.roundRect(-0.32, 0.2, 0.64, 0.85, 0.25); g.fill(); g.fillStyle = color; g.beginPath(); g.moveTo(-1.1, 0.42); g.bezierCurveTo(-1.1, -1.25, 1.1, -1.25, 1.1, 0.42); g.quadraticCurveTo(0, 0.75, -1.1, 0.42); g.fill(); }      // mushroom
    if (kind === 5) { g.fillStyle = color; g.beginPath(); g.roundRect(-0.95, -0.95, 1.9, 1.9, 0.18); g.fill(); g.strokeStyle = pale; g.lineWidth = 0.06; g.beginPath(); g.moveTo(-0.7, -0.75); g.lineTo(0.3, -0.75); g.stroke(); }      // seaweed
    if (kind === 6) { g.fillStyle = color; g.beginPath(); g.moveTo(-1.1, -0.5); g.bezierCurveTo(-0.6, -1.15, 0.8, -1.1, 1.12, -0.2); g.bezierCurveTo(1.2, 0.7, 0.2, 1.1, -0.5, 0.95); g.bezierCurveTo(-1.1, 0.8, -1.2, 0.1, -1.1, -0.5); g.fill(); g.strokeStyle = pale; g.lineWidth = 0.1; g.beginPath(); g.moveTo(-0.85, -0.45); g.bezierCurveTo(-0.4, -0.95, 0.6, -0.9, 0.88, -0.25); g.stroke(); }      // slice of pork
    if (kind === 7) { disc(1, color); g.strokeStyle = deep; g.lineWidth = 0.06; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.moveTo(0.72 * Math.cos(a), 0.72 * Math.sin(a)); g.lineTo(0.92 * Math.cos(a), 0.92 * Math.sin(a)); } g.stroke(); }      // lotus root
  }

  function flying(g, line, p, t, back) {
    const { spot, note } = p, hand = [line.x + line.size * 0.95, back - line.size * 1.7], since = t - p.t, off = since + (p.src ? early(note) : 0), free = t - p.end;
    if (off < -TOSS) return;
    const own = line.r * weight(note), first = p.src || spot, slide = p.src ? glideAt(note, t).k : 1;      // a glide is thrown to the other place and slides over
    let x = lerp(first.x, spot.x, slide), y = lerp(first.y, spot.y, slide), turn = 0, size = own;
    if (off < 0) { const k = 1 + off / TOSS, up = 1 - (1 - k) ** 2; x = lerp(hand[0], first.x, k); y = lerp(hand[1], first.y, up); turn = p.spin * (1 - k) * 3; size *= 0.15 + 0.85 * k * k; }
    if (free > 0) { const k = free / DROP; if (k >= 1) return; x = lerp(spot.x, spot.seat.x, k); y = lerp(spot.y, spot.seat.y, k * k) - 60 * k * (1 - k); turn = p.spin * k * 4; size = own * (1 - 0.6 * k); }
    size *= stays(t);
    const pulse = since >= 0 ? notePulse(note, t) : null, swell = pulse ? pulse.swell : 0;
    if (pulse && pulse.ring < 1) { g.globalAlpha = (1 - pulse.ring) ** 1.5; g.strokeStyle = line.color; g.lineWidth = 8 * (1 - pulse.ring) + 1; g.beginPath(); g.arc(spot.x, spot.y, line.r + 26 * easeOut(pulse.ring), 0, 7); g.stroke(); g.globalAlpha = 1; }
    const held = since >= 0 && free <= 0, r = size * (1 + (held ? 0.28 * swell + (line.energy ? 0.08 * line.energy(t) : 0) : 0));
    if (held) y += 4 * Math.sin(since * 7);
    g.save(); g.translate(x, y); g.save(); g.rotate(turn); g.scale(r, r); ingredient(g, line.kind, line.color); g.restore(); gloss(g, 0, 0, r * 0.88, 0.62);
    if (held) { g.fillStyle = wordsOn(line.color, CARD, DARK); g.font = `700 ${r * (spot.name.length > 2 ? 0.75 : 0.95)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(spot.name, 0, r * 0.06); }
    g.restore();
  }

  function cook(g, line, t, back) {
    const { size: s, color, kind, throws } = line, next = throws[countUntil(throws, t, 't')], last = throws[countUntil(throws, t, 't') - 1], swell = last ? notePulse(last.note, t).swell : 0;
    const soon = next ? clamp(1 - (next.t - t) / TOSS, 0, 1) : 0, after = last ? Math.exp(-(t - last.t) * 5) : 0, lift = Math.max(Math.sin(soon * Math.PI / 2), after), hop = 0.1 * swell + 0.02 * Math.sin(t * 3 + kind);
    const dark = mix(color, DARK, 0.3), skin = SKINS[kind], look = (last || throws[0]).spot, lean = clamp((look.x - line.x) / 400, -0.15, 0.15);
    const k = 0.92 + 0.22 * line.stage(t);
    g.save(); g.translate(line.x, back + 6 + 2.7 * s * (1 - easeOut((t - 0.05 * kind) / 0.75) * stays(t))); g.scale(s * k, s * k * (1 + hop));      // they pop up from behind the counter
    g.strokeStyle = mix(SHIRT, DARK, 0.12); g.lineWidth = 0.34;    // arms: one throws, one holds a ladle
    const arm = (side, up) => { const ex = side * lerp(0.95, 0.98, up), ey = lerp(-0.45, -1.2, up), hx = side * lerp(0.62, 0.95, up), hy = lerp(-0.12, -1.72, up); g.strokeStyle = mix(SHIRT, DARK, 0.12); g.lineWidth = 0.34; g.beginPath(); g.moveTo(side * 0.5, -0.9); g.lineTo(ex, ey); g.stroke(); g.strokeStyle = skin; g.lineWidth = 0.24; g.beginPath(); g.moveTo(ex, ey); g.lineTo(hx, hy); g.stroke(); g.fillStyle = skin; g.beginPath(); g.arc(hx, hy, 0.17, 0, 7); g.fill(); };
    arm(-1, 0.1 + 0.08 * Math.sin(t * 4 + kind));
    g.fillStyle = litX(g, -0.75, 0.75, SHIRT, 0.17); g.beginPath(); g.moveTo(-0.72, 0.2); g.bezierCurveTo(-0.78, -0.8, -0.6, -1.12, 0, -1.12); g.bezierCurveTo(0.6, -1.12, 0.78, -0.8, 0.72, 0.2); g.closePath(); g.fill();
    g.fillStyle = litX(g, -0.46, 0.46, color, 0.2); g.beginPath(); g.roundRect(-0.46, -0.78, 0.92, 1.1, 0.12); g.fill();      // apron
    g.strokeStyle = color; g.lineWidth = 0.09; g.beginPath(); g.moveTo(-0.4, -0.72); g.lineTo(-0.25, -1.08); g.moveTo(0.4, -0.72); g.lineTo(0.25, -1.08); g.stroke();
    g.fillStyle = dark; g.beginPath(); g.roundRect(-0.25, -0.5, 0.5, 0.3, 0.06); g.fill();
    arm(1, lift);
    g.translate(0, -1.5); g.rotate(lean);
    g.fillStyle = skin; for (const x of [-0.5, 0.5]) { g.beginPath(); g.arc(x, 0.04, 0.12, 0, 7); g.fill(); }
    g.fillStyle = HAIR[kind]; g.beginPath(); g.arc(0, -0.06, 0.54, Math.PI * 0.95, Math.PI * 2.05); g.fill();
    g.fillStyle = orb(g, 0, 0.02, 0.5, skin, 0.16); g.beginPath(); g.ellipse(0, 0.02, 0.48, 0.5, 0, 0, 7); g.fill();
    const up = 0.07 * lift, blink = (t * 0.37 + kind * 0.31) % 1 < 0.035;
    g.fillStyle = g.strokeStyle = DARK; g.lineWidth = 0.05;
    for (const x of [-0.18, 0.18]) { g.beginPath(); if (blink) { g.moveTo(x - 0.06, 0); g.lineTo(x + 0.06, 0); g.stroke(); } else { g.ellipse(x + lean * 0.3, -up, 0.055, 0.075, 0, 0, 7); g.fill(); } }
    g.beginPath(); if (swell > 0.15) { g.ellipse(0, 0.24, 0.1, 0.05 + 0.1 * swell, 0, 0, 7); g.fill(); } else { g.arc(0, 0.16, 0.13, 0.4, Math.PI - 0.4); g.stroke(); }
    g.fillStyle = color; g.globalAlpha = 0.3; for (const x of [-0.31, 0.31]) { g.beginPath(); g.arc(x, 0.16, 0.08, 0, 7); g.fill(); } g.globalAlpha = 1;
    const hat = HATS[kind];
    if (hat === 'band') { g.fillStyle = CARD; g.beginPath(); g.roundRect(-0.53, -0.36, 1.06, 0.19, 0.08); g.fill(); g.fillStyle = color; g.beginPath(); g.arc(0, -0.265, 0.085, 0, 7); g.fill(); g.fillStyle = CARD; g.beginPath(); g.moveTo(0.5, -0.27); g.lineTo(0.78, -0.42); g.lineTo(0.72, -0.12); g.closePath(); g.fill(); }
    if (hat === 'toque') { g.fillStyle = CARD; for (const [x, y, r] of [[-0.3, -0.72, 0.27], [0, -0.85, 0.31], [0.3, -0.72, 0.27]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillRect(-0.42, -0.7, 0.84, 0.38); g.fillStyle = color; g.fillRect(-0.44, -0.4, 0.88, 0.13); }
    if (hat === 'scarf') { g.fillStyle = color; g.beginPath(); g.arc(0, -0.16, 0.53, Math.PI, 0); g.closePath(); g.fill(); g.fillStyle = dark; g.beginPath(); g.roundRect(-0.54, -0.28, 1.08, 0.14, 0.06); g.fill(); }
    if (hat === 'cap') { g.fillStyle = color; g.beginPath(); g.roundRect(-0.47, -0.66, 0.94, 0.42, [0.2, 0.2, 0, 0]); g.fill(); g.fillStyle = CARD; g.fillRect(-0.47, -0.34, 0.94, 0.1); }
    g.restore();
  }

  function soup(g, m, t) {
    const { x, y, rx, ry } = m.bowl, deep = mix(BOWL, DARK, 0.3);
    softSpot(g, x + 26, y + 206, rx * 1.15, 58, 0.6);
    g.fillStyle = DARK; g.globalAlpha = 0.18; g.beginPath(); g.ellipse(x, y + 218, rx * 0.72, 26, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    g.fillStyle = deep; g.beginPath(); g.roundRect(x - rx * 0.4, y + 170, rx * 0.8, 50, 12); g.fill();
    g.fillStyle = litX(g, x - rx - 18, x + rx + 18, BOWL, 0.3); g.beginPath(); g.moveTo(x - rx - 18, y); g.bezierCurveTo(x - rx, y + 150, x - rx * 0.55, y + 196, x, y + 196); g.bezierCurveTo(x + rx * 0.55, y + 196, x + rx, y + 150, x + rx + 18, y); g.closePath(); g.fill();
    g.strokeStyle = RIM; g.globalAlpha = 0.85; g.lineWidth = 7; g.beginPath();      // the wave pattern round the bowl
    for (let i = -4; i <= 4; i++) { const px = x + i * 58, py = y + 124 - Math.abs(i) * 6; g.moveTo(px - 25, py); g.arc(px, py, 25, Math.PI, 0); g.moveTo(px - 11, py); g.arc(px, py, 11, Math.PI, 0); }
    g.stroke(); g.globalAlpha = 1;
    g.fillStyle = litX(g, x - rx, x + rx, RIM, 0.16); g.beginPath(); g.ellipse(x, y, rx + 18, ry + 15, 0, 0, 7); g.fill();
    const broth = g.createLinearGradient(0, y - ry, 0, y + ry); broth.addColorStop(0, mix(SOUP, '#000000', 0.4)); broth.addColorStop(0.4, SOUP); broth.addColorStop(1, mix(SOUP, '#ffffff', 0.16)); g.fillStyle = broth; g.beginPath(); g.ellipse(x, y + 5, rx, ry, 0, 0, 7); g.fill();
    g.save(); g.clip();
    g.strokeStyle = NOODLE; g.lineWidth = 9;
    for (const [nx, ny, r, a] of m.noodles) { g.beginPath(); g.ellipse(x + nx * rx, y + 8 + ny * ry, r * rx, r * ry, 0, a + 0.15 * Math.sin(t + a), a + 3.6 + 0.15 * Math.sin(t + a)); g.stroke(); }
    g.restore();
    for (const p of m.toppings) if (t >= p.t) {
      const land = p.lands[countUntil(p.lands, t, 't') - 1], since = land ? t - land.t : t - p.t, hit = Math.exp(-since * 7);
      if (since < 0.5) { g.globalAlpha = (1 - since / 0.5) ** 1.5; g.strokeStyle = CARD; g.lineWidth = 5; const r = p.r + 40 * easeOut(since / 0.5); g.beginPath(); g.ellipse(p.x, p.y + 6, r, r * 0.42, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
      const k = popIn((t - p.t) / 0.25 + 0.4) * p.r * (1 + 0.12 * hit) * stays(t), bob = 2 * Math.sin(t * 2 + p.x);
      g.fillStyle = DARK; g.globalAlpha = 0.22; g.beginPath(); g.ellipse(p.x, p.y + 9, k, k * 0.6, 0, 0, 7); g.fill(); g.globalAlpha = 1;
      g.save(); g.translate(p.x, p.y + bob - 10 * hit); g.scale(k, k * 0.66); ingredient(g, p.line.kind, p.line.color); gloss(g, 0, 0, 0.88, 0.62); g.restore();
    }
    g.strokeStyle = CARD; g.lineWidth = 12;                        // steam
    for (let i = 0; i < 5; i++) { const k = (t * 0.3 + i * 0.37) % 1, sx = x - 190 + i * 95, sy = y - 60 - 190 * k; g.globalAlpha = 0.2 * Math.sin(Math.PI * k); g.beginPath(); g.moveTo(sx, sy); g.bezierCurveTo(sx + 24, sy - 24, sx - 24, sy - 48, sx + 6 * Math.sin(t * 2 + i), sy - 76); g.stroke(); }
    g.globalAlpha = 1;
  }

  function sing(g, o, f) {
    const { t } = f, { hit, level, ring, on } = sung(o, t), shown = t >= o.opens ? 1 : 0.35, loud = Math.max(level * 0.8, hit), rows = 9, bars = voiceBars(f, o, rows), { x, rx, ry } = o, y = o.y + 5 * Math.sin(t * 1.3);
    g.strokeStyle = EDGE; g.lineWidth = 7; g.beginPath(); g.moveTo(x, -900); g.lineTo(x, y - ry); g.stroke();
    if (ring < 1) { g.globalAlpha = (1 - ring) ** 1.5; g.strokeStyle = o.color; g.lineWidth = 10 * (1 - ring) + 1; const more = 44 * easeOut(ring); g.beginPath(); g.ellipse(x, y, rx + more, ry + more, 0, 0, 7); g.stroke(); }
    const glow = g.createRadialGradient(x, y, rx * 0.4, x, y, ry * 1.6); glow.addColorStop(0, o.color); glow.addColorStop(1, o.color + '00');
    g.globalAlpha = 0.12 + 0.3 * loud; g.fillStyle = glow; g.fillRect(x - ry * 1.6, y - ry * 1.6, ry * 3.2, ry * 3.2); g.globalAlpha = 1;
    g.save(); g.translate(x, y); g.rotate(0.03 * Math.sin(t * 1.1)); g.scale(1 + 0.05 * hit, 1 + 0.05 * hit);
    g.fillStyle = litX(g, -rx, rx, mix(WALL, o.color, shown), 0.26); g.beginPath();          // each rib swells with its own frequency, low at the bottom
    const rib = i => { const a = (i + 0.5) / rows * 2 - 1; return rx * (Math.sqrt(1 - a * a * 0.82) * 0.86 + 0.2 * bars[rows - 1 - i]); }, tall = ry * 2 / rows;
    for (let i = 0; i < rows; i++) { const r = rib(i); g.roundRect(-r, -ry + i * tall - 1, r * 2, tall + 2, tall * 0.48); }
    g.fill();
    g.strokeStyle = mix(o.color, DARK, 0.28); g.globalAlpha = 0.6; g.lineWidth = 3.5; g.beginPath(); for (let i = 1; i < rows; i++) { const r = Math.min(rib(i), rib(i - 1)) * 0.94; g.moveTo(-r, -ry + i * tall); g.quadraticCurveTo(0, -ry + i * tall + 9, r, -ry + i * tall); } g.stroke(); g.globalAlpha = 1;
    g.fillStyle = DARK; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(-rx * 0.5, s * (ry + 8) - 12, rx, 24, 8); g.fill(); }
    g.strokeStyle = mix(o.color, DARK, 0.2); g.lineWidth = 8; g.beginPath(); for (const d of [-12, 0, 12]) { g.moveTo(d, ry + 20); g.lineTo(d * 1.4 + 5 * Math.sin(t * 2), ry + 62); } g.stroke();
    const face = wordsOn(o.color, CARD, DARK), e = rx * 0.36, shut = on && level > 0.5 && hit < 0.3;
    g.fillStyle = g.strokeStyle = face; g.lineWidth = rx * 0.06;
    for (const s of [-1, 1]) { g.beginPath(); if (shut) { g.arc(s * e, -ry * 0.16, rx * 0.12, Math.PI + 0.3, -0.3); g.stroke(); } else { g.ellipse(s * e, -ry * 0.18, rx * 0.085, rx * 0.12, 0, 0, 7); g.fill(); } }
    const open = on ? loud : 0; g.beginPath(); if (open > 0.06) { g.ellipse(0, ry * 0.17, rx * (0.16 + 0.12 * open), rx * (0.05 + 0.34 * open), 0, 0, 7); g.fill(); } else { g.arc(0, ry * 0.08, rx * 0.2, 0.5, Math.PI - 0.5); g.stroke(); }
    g.restore();
  }

  function clock(g, x, y, t, duration, aside, w) {
    const cx = aside ? w - 92 : x, a = t / duration * Math.PI * 2 - Math.PI / 2;
    g.fillStyle = mix(WALL, CARD, 0.5); g.strokeStyle = EDGE; g.lineWidth = 7; g.beginPath(); g.arc(cx, y, 44, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = QUIET; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, y); g.lineTo(cx + 28 * Math.cos(a), y + 28 * Math.sin(a)); g.stroke();
  }

  function cleaver(g, x, y, hit) {                                 // chops on the kick
    const up = 1 - Math.min(1, hit * 1.9), jump = 12 * hit;
    g.fillStyle = mix(WOOD, CARD, 0.45); g.strokeStyle = EDGE; g.lineWidth = 5; g.beginPath(); g.roundRect(x - 100, y, 200, 34, 10); g.fill(); g.stroke();
    g.strokeStyle = mix('#5d9c4a', CARD, 0.15); g.lineWidth = 24; g.beginPath(); g.moveTo(x - 78, y - 14); g.lineTo(x - 14, y - 14); g.stroke();      // a leek
    g.strokeStyle = CARD; g.beginPath(); for (const [dx, k] of [[34, 1], [62, 0.6]]) { g.moveTo(x + dx, y - 14 - jump * k); g.lineTo(x + dx + 4, y - 14 - jump * k); } g.stroke();
    if (hit > 0.05) { g.globalAlpha = Math.min(1, hit); g.strokeStyle = DRUMS; g.lineWidth = 7; g.beginPath(); for (const a of [-2.7, -2.25, -0.9, -0.45]) { const r = 70 + 46 * (1 - hit); g.moveTo(x + 8 + r * Math.cos(a), y + r * Math.sin(a) * 0.8); g.lineTo(x + 8 + (r + 24) * Math.cos(a), y + (r + 24) * Math.sin(a) * 0.8); } g.stroke(); g.globalAlpha = 1; }
    g.save(); g.translate(x + 100, y - 30 - 34 * up); g.rotate(0.42 * up);
    g.fillStyle = lit(g, -44, 26, STEEL, 0.3); g.beginPath(); g.roundRect(-128, -44, 112, 70, 7); g.fill(); g.fillStyle = mix(STEEL, CARD, 0.6); g.fillRect(-126, 14, 108, 11); g.fillStyle = WALL; g.beginPath(); g.arc(-112, -29, 6, 0, 7); g.fill();
    g.fillStyle = mix(mix(DRUMS, DARK, 0.25), DRUMS, hit * 1.5); g.beginPath(); g.roundRect(-18, -40, 76, 26, 11); g.fill(); g.restore();
  }

  function pot(g, x, y, hit, t) {                                  // the lid jumps on the snare
    g.fillStyle = litX(g, x - 82, x + 82, STEEL, 0.34); g.beginPath(); g.roundRect(x - 82, y - 78, 164, 112, [8, 8, 26, 26]); g.fill();
    g.strokeStyle = mix(STEEL, DARK, 0.3); g.lineWidth = 11; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(x + s * 84, y - 46); g.lineTo(x + s * 98, y - 46); } g.stroke();
    g.fillStyle = mix(mix(STEEL, DRUMS, 0.35), DRUMS, hit * 1.5); g.fillRect(x - 82, y - 24, 164, 14);
    if (hit > 0.03) { g.fillStyle = CARD; for (const [dx, r] of [[-62, 20], [-22, 27], [26, 25], [64, 18]]) { g.globalAlpha = 0.6 * hit; g.beginPath(); g.arc(x + dx * (1.4 - 0.4 * hit), y - 92 - 34 * (1 - hit), r * (1.5 - 0.5 * hit), 0, 7); g.fill(); } g.globalAlpha = 1; }
    g.save(); g.translate(x, y - 80 - 48 * hit - 2 * Math.abs(Math.sin(t * 5))); g.rotate(0.22 * hit);
    g.fillStyle = litX(g, -90, 90, mix(STEEL, CARD, 0.2), 0.3); g.beginPath(); g.ellipse(0, 0, 90, 24, 0, Math.PI, 0); g.closePath(); g.fill(); g.fillStyle = mix(STEEL, DARK, 0.25); g.beginPath(); g.roundRect(-92, -4, 184, 11, 5); g.fill();
    g.fillStyle = mix(mix(DRUMS, DARK, 0.25), DRUMS, hit * 1.5); g.beginPath(); g.arc(0, -31, 12, 0, 7); g.fill(); g.restore();
  }

  function chopsticks(g, x, y, hit) {                              // click together on the hats
    const open = 0.17 * (1 - Math.min(1, hit * 1.8)) + 0.02;
    g.save(); g.translate(x, y); g.rotate(-0.72);
    for (const s of [-1, 1]) { g.save(); g.translate(168, 0); g.rotate(s * open); g.strokeStyle = mix(mix(DRUMS, DARK, 0.2), DRUMS, hit * 1.6); g.lineWidth = 12; g.beginPath(); g.moveTo(0, s * 5); g.lineTo(-176, s * 5); g.stroke(); g.strokeStyle = CARD; g.beginPath(); g.moveTo(-22, s * 5); g.lineTo(-12, s * 5); g.stroke(); g.restore(); }
    if (hit > 0.05) { g.globalAlpha = Math.min(1, hit * 1.2); g.strokeStyle = DRUMS; g.lineWidth = 5; g.beginPath(); for (const a of [2.4, 3.14, 3.9]) { const r = 22 + 16 * (1 - hit); g.moveTo(-8 + r * Math.cos(a), r * Math.sin(a)); g.lineTo(-8 + (r + 15) * Math.cos(a), (r + 15) * Math.sin(a)); } g.stroke(); g.globalAlpha = 1; }
    g.restore();
  }

  SCENES.push({ id: 'ramen', name: 'Ramen kitchen', starts: 'light', looks: LOOKS, prepare, draw });
})();
