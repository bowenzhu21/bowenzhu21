function drawBridgeRail(ctx, project, travel) {
  const rail = -11.7;
  const hanger = -11.82;
  const width = ctx.canvas.width;
  const section = 4;
  const near = Math.ceil((travel - 24) / section) * section;
  const far = Math.floor((travel + 264) / section) * section;

  function face(color, ...vertices) {
    const points = vertices.map(([s, l, h]) => project(s, l, h));
    if (points.some(p => p.z < .6)) return;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; ++i) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function strip(s, end, l1, h1, l2, h2, color) {
    face(color, [s, l1, h1], [end, l1, h1], [end, l2, h2], [s, l2, h2]);
  }

  function upright(s, l, bottom, top, thickness, color) {
    strip(s - thickness / 2, s + thickness / 2, l, bottom, l, top, color);
  }

  const cableHeight = s => 9.4 + .00042 * (s - travel) ** 2;
  function cableSection(s, end) {
    const h1 = cableHeight(s), h2 = cableHeight(end);
    face("#713e2e", [s, hanger, h1], [end, hanger, h2],
      [end, hanger, h2 + .61], [s, hanger, h1 + .61]);
    face("#b66345", [s, hanger, h1 + .15], [end, hanger, h2 + .15],
      [end, hanger, h2 + .47], [s, hanger, h1 + .47]);
    face("#dc9670", [s, hanger, h1 + .47], [end, hanger, h2 + .47],
      [end, hanger, h2 + .58], [s, hanger, h1 + .58]);
  }

  function lamp(s) {
    const base = rail - .05;
    upright(s, base, .2, 1.60, .29, "#65392d");
    upright(s, base, 1.56, 5.19, .13, "#8d4d38");
    upright(s - .045, base, 1.58, 5.17, .035, "#c7815b");
    const p = (l, h) => project(s, l, h);
    const [foot, bend, arm, tip, side] = [
      p(base, 4.98), p(base, 5.57), p(base + .43, 5.57),
      p(base + 1, 5.57), project(s + .11, base, 4.98)
    ];
    ctx.beginPath();
    ctx.moveTo(foot.x, foot.y);
    ctx.quadraticCurveTo(bend.x, bend.y, arm.x, arm.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.lineWidth = Math.max(.42, Math.hypot(side.x - foot.x, side.y - foot.y));
    ctx.strokeStyle = "#95563d";
    ctx.stroke();
    strip(s - .16, s + .16, base + .70, 5.55, base + 1.28, 5.55, "#835139");
    strip(s - .16, s + .16, base + 1.28, 5.55, base + 1.28, 5.43, "#654a38");
    strip(s - .15, s + .15, base + .72, 5.43, base + 1.26, 5.43, "#d7c9a8");
  }

  ctx.save();
  // The last sliver of deck and cable continue to the distant tower.
  strip(far, travel + 12000, rail - .18, .18, rail + 1.45, .18, "#938777");
  strip(far, travel + 12000, rail, .18, rail, 1.26, "#8f634c");
  for (let s = far + 240; s > far; s -= 12) cableSection(s - 12, s);

  for (let s = far - section; s >= near; s -= section) {
    const end = s + section;
    const left = project(s, rail, .18), right = project(end, rail, .18);
    if (left.z < .6 || Math.max(left.x, right.x) < -120 || Math.min(left.x, right.x) > width + 120) continue;

    cableSection(s, end);
    if ((s - 12) % 24 === 0) {
      const top = cableHeight(s);
      for (const offset of [-.105, .105]) {
        upright(s + offset, hanger, .2, top + .18, .074, "#794936");
        upright(s + offset - .012, hanger, .2, top + .15, .026, "#cd875c");
      }
      upright(s, hanger, top - .10, top + .63, .28, "#a86646");
      upright(s - .09, hanger, top - .06, top + .62, .046, "#d59a72");
    }
    if ((s - 4) % 48 === 0) lamp(s);

    strip(s, end, rail - .18, .18, rail + 1.45, .18, "#aa9c89");
    strip(s, end, rail + 1.45, .18, rail + 1.45, 0, "#714e3b");
    strip(s, s + .028, rail - .16, .183, rail + 1.44, .183, "#70665c");

    const separation = Math.abs(right.x - left.x) / 16;
    const resolved = Math.max(0, Math.min(1, (separation - .7) / 1.8));
    if (resolved > .3) {
      ctx.globalAlpha = .24 * resolved;
      for (let i = 0; i < 16; i++) {
        const picket = s + i * .25;
        face("#59493d", [picket, rail, .184], [picket + .047, rail, .184],
          [picket + .32, rail + .76, .184], [picket + .27, rail + .76, .184]);
      }
      ctx.globalAlpha = 1;
    }
    if (resolved < 1) {
      ctx.globalAlpha = .20 * (1 - resolved);
      strip(s, end, rail, .32, rail, 1.20, "#6e402e");
    }
    if (resolved > 0) {
      ctx.globalAlpha = resolved;
      for (let i = 1; i < 16; i++) {
        const picket = s + i * .25;
        upright(picket, rail, .29, 1.2, .046, "#794330");
      }
    }
    ctx.globalAlpha = 1;
    strip(s, end, rail, .27, rail, .37, "#78432f");
    strip(s, end, rail, 1.17, rail, 1.26, "#8c4a32");
    strip(s, end, rail - .10, 1.28, rail + .04, 1.28, "#ce8761");
    strip(s - .12, s + .12, rail + .12, .18, rail + .12, .24, "#674432");
    upright(s, rail + .01, .19, 1.32, .13, "#8a4a34");
    upright(s - .039, rail + .02, .21, 1.30, .025, "#c0805a");
  }

  const edge = 9.1;
  strip(far, travel + 12000, edge, 0, edge, .85, "#946a55");
  for (let s = far - section; s >= near; s -= section) {
    const end = s + section;
    const a = project(s, edge, 0), b = project(end, edge, 0);
    if (a.z < .6 || Math.min(a.x, b.x) > width + 2) continue;
    strip(s, end, edge - .13, 0, edge - .13, .22, "#814c38");
    strip(s, end, edge - .13, .22, edge + .17, .22, "#b59174");
    strip(s, end, edge, .76, edge, .88, "#97523a");
    strip(s, end, edge - .05, .88, edge + .08, .88, "#c9845b");
    const picketSpacing = Math.abs(b.x - a.x) / 12;
    if (picketSpacing < 1.5) {
      ctx.globalAlpha = .22;
      strip(s, end, edge, .22, edge, .76, "#854c37");
      ctx.globalAlpha = 1;
    } else {
      for (let i = 1; i < 12; i++) upright(s + i / 3, edge, .22, .76, .063, "#884b34");
    }
    upright(s, edge, .20, .9, .12, "#875037");
  }
  ctx.restore();
}
