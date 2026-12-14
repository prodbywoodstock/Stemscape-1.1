// NIGHT CITY: the song switches a skyline on, window by window.
// A stem is a tower. A floor is a pitch, so higher notes are higher up, and left to right along the floor is how far into the
// song the note comes. The window lights up exactly on the note, shines and shows its name while it sounds, and stays lit
// afterwards. By the end every window the song has played is glowing. Vocals are a neon sign: the lips sing every word and
// the tubes under them are the frequencies. The kick lights the street lamps, the snare sweeps searchlights over the roofs and
// the hats blink the masts. The moon crosses the sky once per song.

(() => {
  const LOOKS = {
    light: {                                                       // just after sunset
      PAPER: '#f9e3d6', INK: '#352a45', QUIET: '#6d5a72', CARD: '#fffaf0', HORIZON: '#f3b7a4', MOON: '#fff3dc', BACK: '#e3b3b4', WALL: '#715a83', EDGE: '#584569', BLIND: '#89739a', STREET: '#4a3a5b', LAMP: '#fff0b8', DRUMS: '#a8541c',
      COLORS: ['#d63a4a', '#2c62b8', '#b36200', '#1b7d5c', '#8544b0', '#0f7c90', '#c43a83', '#82532c'],
      GLOWS: ['#ff8a80', '#8fc0ff', '#ffc25e', '#86e8ba', '#d9a8ff', '#7fe3ee', '#ffa0cf', '#ecc598'],
    },
    dark: {                                                        // midnight
      PAPER: '#0c0e1f', INK: '#f4f0ff', QUIET: '#9c9abd', CARD: '#fffbe9', HORIZON: '#3a2758', MOON: '#f7edcf', BACK: '#1b1b38', WALL: '#1a1d3a', EDGE: '#2d3160', BLIND: '#272b50', STREET: '#080914', LAMP: '#ffe9a0', DRUMS: '#ffc65c',
      COLORS: ['#ff6b72', '#67a9ff', '#ffb547', '#52dfa0', '#c58cff', '#3ad6e6', '#ff86c2', '#e0b080'],
      GLOWS: ['#ff8a8f', '#8fc2ff', '#ffcb78', '#83ecbd', '#d7adff', '#7ce6f1', '#ffa6d3', '#efc9a0'],
    },
  };
  let PAPER, INK, QUIET, CARD, HORIZON, MOON, BACK, WALL, EDGE, BLIND, STREET, LAMP, DRUMS, COLORS, GLOWS;
  const wear = look => { ({ PAPER, INK, QUIET, CARD, HORIZON, MOON, BACK, WALL, EDGE, BLIND, STREET, LAMP, DRUMS, COLORS, GLOWS } = tinted(LOOKS[look])); };
  const FONT = '"Century Gothic", "Segoe UI", system-ui, sans-serif';
  const ROOFS = ['mast', 'steps', 'tank', 'dome', 'slant', 'mast', 'steps', 'tank'];

  function prepare(song, w, h, look) {
    wear(look);
    const { midi, duration } = song, { lines: stems, drums, voice } = toLines(midi, COLORS.length), count = stems.length;
    const head = headerSize(count + !!voice + !!drums.length), view = viewOf(head, w, h), street = view.h - 78;
    const places = count + !!voice, gap = places > 5 ? 14 : 26, M = 48, share = voice && count ? 0.82 : 1;      // the sign is a little narrower
    const wide = Math.min(400, (w - M * 2 - gap * (places - 1)) / ((count || 0) + (voice ? share : 0) || 1)), signWide = voice ? (count ? wide * share : 420) : 0, total = wide * count + signWide + gap * (places - 1);
    const slot = voice ? Math.floor(count / 2) : -1, left = [];   // the sign stands in the middle of the skyline
    for (let i = 0, x = (w - total) / 2; i < places; i++) { left.push(x); x += (i === slot ? signWide : wide) + gap; }

    const lines = stems.map((stem, i) => {
      const line = { ...stem, color: COLORS[stem.tint], glow: inks[stem.tint] ? mix(COLORS[stem.tint], '#ffffff', 0.25) : GLOWS[stem.tint], opens: stem.notes[0].start, board: boardOf(stem.notes), x: left[i + (voice && i >= slot ? 1 : 0)], wide, roof: ROOFS[stem.tint] };
      const pitches = [...new Set(stem.notes.map(n => n.pitch))].sort((a, b) => a - b), spread = spreadPitches(stem, stems, { high: 250, low: street - 130 });
      line.at = spread.at; line.pitches = pitches;
      const floors = pitches.length, room = floors > 1 ? Math.min(...spread.ys.slice(1).map((y, k) => spread.ys[k] - y)) : 90;
      line.tall = clamp(room * 0.72, 18, 66); line.ys = spread.ys;
      line.top = spread.ys[floors - 1] - line.tall / 2 - 34;
      const pad = wide > 170 ? 18 : 11, cols = Math.max(2, Math.min(Math.floor((wide - pad * 2 + 8) / (line.tall > 34 ? 46 : 34)), Math.max(3, midi.bars.length - 1) * (midi.bars.length < 6 ? 2 : 1))), cell = (wide - pad * 2 + 8) / cols;
      line.cell = cell - 8;
      const seen = new Map();
      for (const note of stem.notes) {                             // one window per floor and stretch of the song
        const col = Math.min(cols - 1, Math.floor(note.start / duration * cols)), k = spread.at.get(note.pitch), id = k * 100 + col;
        if (!seen.has(id)) seen.set(id, { x: line.x + pad + col * cell, y: spread.ys[k], visits: [], name: noteName(note) });
        seen.get(id).visits.push({ t: note.start, note });
      }
      line.windows = [...seen.values()];
      line.paneOf = new Map(line.windows.flatMap(v => v.visits.map(x => [x.note, v])));
      line.shutters = pitches.flatMap((_, k) => Array.from({ length: cols }, (_, c) => [line.x + pad + c * cell, spread.ys[k]]));
      const win = note => line.windows.find(v => v.visits.some(x => x.note === note)), groups = onsets(stem.notes).map(gr => { const all = gr.map(win); return { t: gr[0].start, x: all.reduce((s, v) => s + v.x + line.cell / 2, 0) / all.length, y: all.reduce((s, v) => s + v.y, 0) / all.length }; });
      line.look = t => { const p = groups[countUntil(groups, t, 't') - 1]; return p ? [p.x, p.y] : null; };
      return line;
    });

    const sign = voice && { ...voice, color: COLORS[voice.tint], x: left[slot] + signWide / 2, wide: signWide, top: count ? Math.max(330, Math.min(...lines.map(l => l.top)) + 120) : 330, bottom: street - 120 };
    const kit = Object.fromEntries(drumKit(drums).map(d => [d.name, d])), next = chance(21);
    const far = Array.from({ length: 13 }, (_, i) => ({ x: -260 + i * 125, w: 92 + 50 * next(), top: street - 260 - 380 * next() })), stars = Array.from({ length: 46 }, () => [next() * 1400 - 160, next() * street * 0.6, 1.2 + 2 * next(), next() * 6]);
    const keys = [...lines, ...extraKeys(midi, voice, drums, COLORS, DRUMS)];
    const camera = planCamera({
      view, bars: midi.bars, duration, home: [w / 2, view.h / 2, 1],
      grow: [...lines.flatMap(l => l.windows.map(v => ({ t: v.visits[0].t, box: [v.x - 110, v.y - 120, v.x + 150, v.y + 120] }))), { t: 0, box: [160, street - 420, w - 160, street + 30] }, ...(sign ? [{ t: sign.opens, box: [sign.x - 140, sign.top - 40, sign.x + 140, sign.bottom] }] : [])],
      targets: [...lines.map(line => ({ part: line.part, notes: line.notes, at: line.look })), ...stayPut(voice, sign?.x, sign && sign.top + 200)],
    });
    return { view, head, keys, lines, sign, kit, far, stars, street, lit: lines.reduce((s, l) => s + l.windows.length, 0), camera, beats: beatsOf(midi) };
  }

  function draw(g, w, h, f, m) {
    wear(f.look);
    const { t } = f, { view, street, kit } = m, cam = cameraAt(m.camera, f.camera, t, m.beats), strike = (name, speed) => kit[name] && t >= kit[name].opens ? struck(kit[name].hits, t, speed) : 0;
    const sky = g.createLinearGradient(0, view.y, 0, view.y + view.h);
    sky.addColorStop(0, PAPER); sky.addColorStop(1, HORIZON);
    g.fillStyle = PAPER; g.fillRect(0, 0, w, view.y + 1); g.fillStyle = sky; g.fillRect(0, view.y, w, h - view.y);
    g.save();
    g.translate(view.x + view.w / 2, view.y + view.h / 2);
    g.rotate(cam.turn); g.scale(cam.zoom, cam.zoom); g.translate(-cam.x, -cam.y);
    g.lineCap = g.lineJoin = 'round';

    g.fillStyle = CARD;
    for (const [x, y, r, p] of m.stars) { g.globalAlpha = 0.3 + 0.3 * Math.sin(t * 1.5 + p); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    const day = t / f.duration, mx = lerp(130, w - 130, day), my = 230 - 110 * Math.sin(Math.PI * day);
    g.fillStyle = MOON; g.globalAlpha = 0.15; g.beginPath(); g.arc(mx, my, 92, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = orb(g, mx, my, 56, MOON, 0.12); g.beginPath(); g.arc(mx, my, 56, 0, 7); g.fill();
    g.fillStyle = mix(MOON, PAPER, 0.35); for (const [x, y, r] of [[-18, -14, 11], [14, 12, 15], [20, -22, 7]]) { g.beginPath(); g.arc(mx + x, my + y, r, 0, 7); g.fill(); }

    const beam = strike('Snare', 5);                               // searchlights
    if (beam > 0.02) for (const [x, a] of [[w * 0.18, -1.2], [w * 0.82, -1.94]]) {
      const lean = a + 0.25 * Math.sin(t * 2), light = g.createRadialGradient(x, street, 60, x, street, 1250);
      light.addColorStop(0, LAMP); light.addColorStop(1, LAMP + '00');
      g.globalAlpha = 0.6 * beam; g.fillStyle = light; g.beginPath(); g.moveTo(x, street); g.lineTo(x + 1300 * Math.cos(lean - 0.1), street + 1300 * Math.sin(lean - 0.1)); g.lineTo(x + 1300 * Math.cos(lean + 0.1), street + 1300 * Math.sin(lean + 0.1)); g.closePath(); g.fill(); g.globalAlpha = 1;
    }
    const side = cam.x - w / 2;                                    // two rows of houses further away, each fainter than the one in front
    for (const [k, up, off, far] of [[0.62, 150, 64, 0.45], [0, 0, 0, 0.25]]) {
      const color = mix(BACK, HORIZON, k);
      for (const b of m.far) { const x = b.x + off + side * far, top = b.top - up; g.fillStyle = litX(g, x, x + b.w, color, 0.05); g.beginPath(); g.roundRect(x, top, b.w, street - top + 10, 4); g.fill(); }
      g.fillStyle = mix(color, LAMP, k ? 0.22 : 0.4); g.beginPath();
      m.far.forEach((b, i) => { for (let n = 0; n < 9; n++) if ((i * 5 + n * 7 + (k ? 1 : 0)) % 4 < 2) g.rect(b.x + off + side * far + 14 + n % 3 * 27, b.top - up + 22 + (n * 13 + i * 5) % 11 * 34, 9, 13); }); g.fill();
      haze(g, w / 2, street + 30, 1100, 330, HORIZON, 0.5);
    }
    const blink = strike('Hat', 11);
    const rise = (line, paint) => { const k = easeOut((t - 0.07 * m.lines.indexOf(line)) / 0.85) * stays(t); g.save(); if (k < 1) g.translate(0, (1 - k) * (street - line.top + 130)); paint(); g.restore(); };      // the towers come up out of the street
    spotlight(g, m.lines, line => rise(line, () => tower(g, line, t, street, blink)));
    spotlight(g, [false, true].flatMap(on => m.lines.map(line => ({ line, on }))), ({ line, on }) => { for (const v of line.windows) if (t >= v.visits[0].t) rise(line, () => pane(g, line, v, t, on)); });
    for (const line of m.lines) glides(g, line, t, (from, n) => {      // a neon arc from window to window
      const a = line.paneOf.get(line.notes.findLast(a => a.pitch === from && a.start < n.start)), b = line.paneOf.get(n), mid = v => [v.x + line.cell / 2, v.y];
      return a && b ? swoop(mid(a), mid(b), 0.45) : null;
    }, { color: line.glow, wide: 12, head: (x, y) => { haze(g, x, y, 60, 60, line.glow, 0.8); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } });
    if (m.sign) spotlight(g, [m.sign], s => neon(g, s, f, street));
    const fog = g.createLinearGradient(0, street - 260, 0, street); fog.addColorStop(0, HORIZON + '00'); fog.addColorStop(1, HORIZON + '70'); g.fillStyle = fog; g.fillRect(-900, street - 260, w + 1800, 262);
    road(g, w, street, strike('Kick', 6), !!kit.Kick, t);
    for (const line of m.lines) if (t >= line.opens) haze(g, line.x + line.wide / 2, street + 52, line.wide * 0.55, 120, line.glow, 0.3 * beside(line.part));      // the wet road mirrors the windows
    if (m.sign && t >= m.sign.opens) haze(g, m.sign.x, street + 52, m.sign.wide * 0.7, 130, m.sign.color, 0.25 + 0.4 * m.sign.level(t));
    g.restore();
    drawHeader(g, w, f, { ...m.head, keys: m.keys, ink: INK, quiet: QUIET, paper: PAPER, font: FONT,                    // a neon sign
      type: { title: `400 70px ${FONT}`, credit: `400 32px ${FONT}`, side: `400 35px ${FONT}`, name: `400 26px ${FONT}`, ink: f.look === 'dark' ? '#ffc4ea' : '#8a3f74', glow: f.look === 'dark' && '#ff4fb8' } });
  }

  function tower(g, line, t, street, blink) {
    const { x, wide, top, roof } = line, loud = line.energy && t >= line.opens ? line.energy(t) : 0, cx = x + wide / 2;
    const deep = clamp((540 - cx) / 540, -1, 1) * 24, wall = deep >= 0 ? x + wide : x;      // we stand in the middle, so we see the inner side of every tower
    g.fillStyle = litX(g, wall, wall + deep || wall + 1, mix(WALL, '#000000', 0.42), 0.1); g.beginPath(); g.moveTo(wall, top); g.lineTo(wall + deep, top + Math.abs(deep) * 1.1); g.lineTo(wall + deep, street + 6); g.lineTo(wall, street + 8); g.closePath(); g.fill();
    g.fillStyle = litX(g, x, x + wide, WALL, 0.13); g.strokeStyle = EDGE; g.lineWidth = 4;
    if (roof === 'steps') for (const [k, up] of [[0.62, 26], [0.3, 50]]) { g.beginPath(); g.rect(cx - wide * k / 2, top - up, wide * k, up + 4); g.fill(); g.stroke(); }
    if (roof === 'dome') { g.beginPath(); g.ellipse(cx, top, wide * 0.3, 46, 0, Math.PI, 0); g.fill(); g.stroke(); }
    if (roof === 'slant') { g.beginPath(); g.moveTo(x, top + 2); g.lineTo(x + wide, top - 48); g.lineTo(x + wide, top + 2); g.closePath(); g.fill(); g.stroke(); }
    if (roof === 'tank') { g.beginPath(); for (const d of [-20, 20]) { g.moveTo(x + wide * 0.68 + d, top); g.lineTo(x + wide * 0.68 + d, top - 18); } g.stroke(); g.beginPath(); g.roundRect(x + wide * 0.68 - 28, top - 56, 56, 40, 5); g.fill(); g.stroke(); }
    const mast = top - { mast: 92, steps: 100, dome: 96, slant: 112, tank: 62 }[roof], at = roof === 'slant' ? x + wide - 10 : roof === 'tank' ? x + wide * 0.24 : cx;
    g.beginPath(); g.moveTo(at, top - (roof === 'tank' || roof === 'mast' ? 0 : 44)); g.lineTo(at, mast); g.stroke();
    g.beginPath(); g.rect(x, top, wide, street - top + 8); g.fill(); g.stroke();
    g.fillStyle = mix(EDGE, line.color, 0.25 + 0.75 * loud); g.fillRect(x + 2, top + 2, wide - 4, 9);      // the stem's colour along the roof, brighter when it is loud
    if (blink > 0.02) { g.globalAlpha = 0.35 * blink; g.fillStyle = DRUMS; g.beginPath(); g.arc(at, mast, 34 * blink + 8, 0, 7); g.fill(); g.globalAlpha = 1; }
    g.fillStyle = mix(EDGE, DRUMS, blink * 1.6); g.beginPath(); g.arc(at, mast, 7 + 6 * blink, 0, 7); g.fill();
    g.fillStyle = BLIND; for (const [wx, wy] of line.shutters) g.fillRect(wx, wy - line.tall / 2, line.cell, line.tall);
    g.fillStyle = '#000000'; g.globalAlpha = 0.28; g.beginPath(); for (const [wx, wy] of line.shutters) { g.rect(wx, wy - line.tall / 2, line.cell, 4); g.rect(wx, wy - line.tall / 2 + 4, 4, line.tall - 4); } g.fill(); g.globalAlpha = 1;      // set into the wall
  }

  function pane(g, line, v, t, wanted) {
    const visit = v.visits[countUntil(v.visits, t, 't') - 1], { swell, ring } = notePulse(visit.note, t), busy = swell > 0.02;
    if (busy !== wanted) return;
    const wide = line.cell, tall = line.tall, x = v.x + wide / 2, y = v.y;
    if (!busy) { const late = clamp((t - visit.note.end - 1) / 3, 0, 1); g.fillStyle = mix(line.glow, WALL, 0.3 + 0.5 * late); g.fillRect(v.x, y - tall / 2, wide, tall); g.fillStyle = mix(line.glow, WALL, 0.5 + 0.4 * late);      // people go to bed
      g.fillRect(x - 1.5, y - tall / 2, 3, tall); return; }
    const W = Math.max(wide, 44) * (1 + 0.6 * swell), H = Math.max(tall, 40) * (1 + 0.6 * swell);
    if (ring < 1) { g.globalAlpha = (1 - ring) ** 1.5; g.strokeStyle = line.glow; g.lineWidth = 8 * (1 - ring) + 1; const more = 34 * easeOut(ring); g.beginPath(); g.roundRect(x - W / 2 - more, y - H / 2 - more, W + more * 2, H + more * 2, 8 + more); g.stroke(); }
    g.globalAlpha = 0.28 * Math.min(1, swell * 2); g.fillStyle = line.glow; g.beginPath(); g.roundRect(x - W / 2 - 15, y - H / 2 - 15, W + 30, H + 30, 20); g.fill(); g.globalAlpha = 1;
    g.fillStyle = mix(line.glow, '#ffffff', 0.4 * Math.min(1, swell * 1.5)); g.beginPath(); g.roundRect(x - W / 2, y - H / 2, W, H, 5); g.fill();
    g.strokeStyle = line.color; g.lineWidth = 4; g.stroke();
    const size = Math.min(H * 0.66, W * (v.name.length > 2 ? 0.42 : 0.56), 44);
    g.globalAlpha = Math.min(1, swell * 3); g.fillStyle = '#241a33'; g.font = `700 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v.name, x, y + 2); g.globalAlpha = 1;
  }

  function neon(g, s, f, street) {
    const { t } = f, { hit, level, ring, on } = sung(s, t), lit = t >= s.opens, loud = Math.max(level * 0.8, hit), W = s.wide, x = s.x, H = s.bottom - s.top, glow = mix(s.color, '#ffffff', 0.25), off = mix(EDGE, s.color, 0.25), scale = Math.min(W / 190, 1.35);
    g.strokeStyle = EDGE; g.lineWidth = 12; g.beginPath(); for (const d of [-W * 0.25, W * 0.25]) { g.moveTo(x + d, s.bottom); g.lineTo(x + d, street + 4); } g.stroke();
    const frame = more => { g.beginPath(); g.roundRect(x - W / 2 - more, s.top - more, W + more * 2, H + more * 2, 20 + more); };
    if (ring < 1) { frame(38 * easeOut(ring)); g.globalAlpha = (1 - ring) ** 1.5; g.strokeStyle = s.color; g.lineWidth = 10 * (1 - ring) + 1; g.stroke(); g.globalAlpha = 1; }
    frame(0); g.fillStyle = STREET; g.fill();
    const tube = (wide, color, path) => { if (lit) { g.globalAlpha = 0.18 + 0.2 * loud; g.strokeStyle = s.color; g.lineWidth = wide * 3.2; path(); g.stroke(); g.globalAlpha = 1; } g.strokeStyle = color; g.lineWidth = wide; path(); g.stroke(); };
    tube(6, lit ? mix(s.color, glow, loud) : off, () => { g.beginPath(); g.roundRect(x - W / 2 + 10, s.top + 10, W - 20, H - 20, 13); });
    const mouth = s.top + 100 * scale, open = on ? 8 + 34 * loud : 3, L = 60 * scale;      // lips
    const lips = () => { g.beginPath(); g.moveTo(x - L, mouth); g.quadraticCurveTo(x - L * 0.45, mouth - (38 + open * 0.6) * scale, x, mouth - (20 + open * 0.6) * scale); g.quadraticCurveTo(x + L * 0.45, mouth - (38 + open * 0.6) * scale, x + L, mouth); g.quadraticCurveTo(x, mouth + (58 + open) * scale, x - L, mouth); g.closePath(); g.moveTo(x - L * 0.72, mouth); g.quadraticCurveTo(x, mouth - open * scale, x + L * 0.72, mouth); g.quadraticCurveTo(x, mouth + open * 1.5 * scale, x - L * 0.72, mouth); g.closePath(); };
    tube(7 * scale, lit ? glow : off, lips);
    const from = mouth + 105 * scale, rows = Math.max(5, Math.floor((s.bottom - 34 - from) / 30)), bars = voiceBars(f, s, rows), step = (s.bottom - 40 - from) / (rows - 1);
    bars.forEach((v, i) => { const y = s.bottom - 40 - i * step, half = (W / 2 - 34) * (0.1 + 0.9 * v); tube(9, lit ? mix(s.color, glow, v) : off, () => { g.beginPath(); g.moveTo(x - half, y); g.lineTo(x + half, y); }); });      // low frequencies at the bottom
  }

  function road(g, w, street, kick, has, t) {
    g.fillStyle = STREET; g.fillRect(-900, street, w + 1800, 2400); const near = g.createLinearGradient(0, street, 0, street + 190); near.addColorStop(0, mix(STREET, HORIZON, 0.4)); near.addColorStop(1, STREET); g.fillStyle = near; g.fillRect(-900, street, w + 1800, 190);
    g.fillStyle = mix(STREET, LAMP, 0.35); for (let x = -880; x < w + 900; x += 120) g.fillRect(x, street + 66, 62, 6);
    for (let i = 0; i < 6; i++) {
      const x = 90 + i * 180, y = street - 84;
      if (kick > 0.02) { const pool = g.createRadialGradient(x, y, 4, x, y, 130); pool.addColorStop(0, LAMP); pool.addColorStop(1, LAMP + '00'); g.globalAlpha = 0.85 * kick; g.fillStyle = pool; g.fillRect(x - 130, y - 130, 260, 260); g.globalAlpha = 0.4 * kick; g.fillStyle = LAMP; g.beginPath(); g.ellipse(x, street + 20, 88, 15, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
      g.strokeStyle = STREET; g.lineWidth = 8; g.beginPath(); g.moveTo(x, street + 4); g.lineTo(x, y + 8); g.stroke();
      g.fillStyle = mix(has ? EDGE : mix(EDGE, LAMP, 0.6), LAMP, kick * 1.7); g.beginPath(); g.arc(x, y, 13 + 7 * kick, 0, 7); g.fill(); g.strokeStyle = STREET; g.lineWidth = 4; g.stroke();
    }
    for (const [speed, lane, way, size] of [[105, 44, 1, 1], [80, 100, -1, 1.1]]) {      // two night drivers
      const span = w + 500, x = way > 0 ? (t * speed + 300) % span - 250 : span - 250 - (t * speed + 700) % span;
      g.save(); g.translate(x, street + lane); g.scale(way * size, size); softSpot(g, 0, 4, 62, 11, 0.8); g.fillStyle = lit(g, -42, 0, EDGE, 0.2); g.beginPath(); g.roundRect(-44, -24, 88, 22, 8); g.fill(); g.beginPath(); g.moveTo(-27, -22); g.lineTo(-15, -41); g.lineTo(15, -41); g.lineTo(28, -22); g.closePath(); g.fill();
      g.fillStyle = LAMP; g.beginPath(); g.arc(41, -15, 5, 0, 7); g.fill(); g.globalAlpha = 0.16; g.beginPath(); g.moveTo(43, -17); g.lineTo(150, -32); g.lineTo(150, 10); g.lineTo(43, -11); g.closePath(); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#05060d'; for (const d of [-25, 25]) { g.beginPath(); g.arc(d, -2, 9, 0, 7); g.fill(); } g.restore();
    }
  }

  SCENES.push({ id: 'city', name: 'Night city', starts: 'dark', looks: LOOKS, prepare, draw });
})();
