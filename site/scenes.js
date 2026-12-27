// Pixel scenes that carry the page from the pond surface to its floor and back up.
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const over = (x, y, t) => t * 16 > bayer[(y & 3) * 4 + (x & 3)] + 0.5;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const cell = () => (innerWidth > 700 ? 3 : 2);

function random(state) {
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}
function brush(c) {
  const box = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
  };
  const oval = (x, y, a, b, color) => {
    for (let i = -Math.ceil(b); i <= b; i++) {
      const r = Math.floor(a * Math.sqrt(Math.max(0, 1 - (i * i) / (b * b || 1))));
      box(x - r, y + i, 2 * r + 1, 1, color);
    }
  };
  const line = (x0, y0, x1, y1, r, color) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) oval(lerp(x0, x1, i / n), lerp(y0, y1, i / n), r, r, color);
  };
  return { box, oval, line };
}
function sheet(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext("2d")];
}
// Dithered vertical gradient through [y, hex] stops.
function gradient(c, w, h, stops, light = () => 0) {
  const image = c.createImageData(w, h);
  const colors = stops.map(([y, hex]) => [y, rgb(hex)]);
  let s = 0;
  for (let y = 0; y < h; y++) {
    while (s < colors.length - 2 && y >= colors[s + 1][0]) s++;
    const [y0, from] = colors[s];
    const [y1, to] = colors[s + 1];
    const t = clamp((y - y0) / (y1 - y0 || 1), 0, 1) * 6;
    for (let x = 0; x < w; x++) {
      const k = (Math.floor(t) + (over(x, y, t % 1) ? 1 : 0)) / 6;
      const lit = light(x, y);
      const i = (y * w + x) * 4;
      for (let j = 0; j < 3; j++) image.data[i + j] = lerp(from[j], to[j], k) + lit;
      image.data[i + 3] = 255;
    }
  }
  c.putImageData(image, 0, 0);
}
// Runs a scene only while it is on screen. Reduced motion redraws on scroll alone.
function run(canvas, build, draw) {
  let visible = false;
  let last = 0;
  let queued = false;
  const frame = (now) => {
    queued = false;
    if (!visible) return;
    if (now - last > 24 || calm) {
      draw(calm ? 0 : now / 1000);
      last = now;
    }
    if (!calm) queue();
  };
  const queue = () => {
    if (!queued) requestAnimationFrame(frame);
    queued = true;
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) queue();
  }).observe(canvas);
  const rebuild = () => {
    build();
    queue();
  };
  new ResizeObserver(rebuild).observe(canvas.parentElement);
  if (calm) addEventListener("scroll", queue, { passive: true });
  return queue;
}

function swimmer(c, x, y, angle, kick) {
  const { oval } = brush(c);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dot = (u, v, r, color) => oval(x + u * cos - v * sin, y + u * sin + v * cos, r, r, color);
  const limb = (points, r, color) => {
    for (let p = 1; p < points.length; p++)
      for (let i = 0; i <= 8; i++)
        dot(lerp(points[p - 1][0], points[p][0], i / 8), lerp(points[p - 1][1], points[p][1], i / 8), r, color);
  };
  for (const [grow, skin, shade] of [
    [1.2, "#062029", "#062029"],
    [0, "#b9fc5c", "#77cc4b"],
  ]) {
    for (const s of [-1, 1]) {
      const foot = [lerp(-21, -9, kick), lerp(5, 13, kick) * s];
      limb([[-7, 4 * s], [lerp(-13, -4, kick), lerp(6, 11, kick) * s], foot], 1.6 + grow, shade);
      for (const toe of [-3, 0, 3]) dot(foot[0] - 2, foot[1] + toe, 1 + grow, skin);
      limb([[3, 5 * s], [lerp(-2, 5, kick), 9 * s], [lerp(-6, 9, kick), lerp(8, 11, kick) * s]], 1.2 + grow, shade);
    }
    dot(-5, 0, 5 + grow, skin);
    dot(0, 0, 6 + grow, skin);
    dot(6, 0, 6 + grow, skin);
    for (const s of [-1, 1]) dot(9, 4.5 * s, 2.6 + grow, grow ? skin : "#ffffff");
  }
  for (const s of [-1, 1]) {
    dot(10, 5 * s, 1, "#191736");
    dot(-3, 2.5 * s, 1, "#77cc4b");
  }
}

export function water(root) {
  const canvas = root.querySelector(".deep");
  const c = canvas.getContext("2d");
  const { box, oval } = brush(c);
  const chest = root.querySelector(".chest");
  let w, h, S, back, floor, path, fish, weeds, lid, chestAt;
  const bubbles = [];
  const frog = { x: 0, y: 0, angle: Math.PI / 2, phase: 0, speed: 0 };

  function build() {
    S = cell();
    w = canvas.width = Math.ceil(canvas.clientWidth / S);
    h = canvas.height = Math.ceil(canvas.clientHeight / S);
    const total = Math.ceil(root.offsetHeight / S);
    const top = root.getBoundingClientRect().top;
    const at = (el, k = 0.5) => {
      const r = el.getBoundingClientRect();
      return (r.top - top + r.height * k) / S;
    };
    const depths = [...root.querySelectorAll(".depth")];
    const lab = root.querySelector("#lab");
    floor = Math.round(at(lab, 0));
    const rand = random(411);
    const [image, b] = sheet(w, total);
    back = image;
    const dive = at(root.querySelector("#dive"), 0);
    const reach = dive * 1.1;
    gradient(
      b,
      w,
      total,
      [
        [0, "#4bc3d1"],
        [dive * 0.72, "#43b9c9"],
        [dive, "#1d7489"],
        [at(depths[0]), "#13617a"],
        [at(depths[1]), "#0e4a63"],
        [at(depths[2]), "#0a354c"],
        [floor, "#062330"],
        [total, "#062330"],
      ],
      (x, y) => {
        if (y > reach) return 0;
        const ray = Math.sin((x + y * 0.42) * 0.05) + Math.sin((x + y * 0.42) * 0.021 + 1);
        return ray > 0.95 && over(x, y, 0.6 * (1 - y / reach)) ? 26 : 0;
      },
    );
    const paint = brush(b);
    // The surface, seen from just beneath it.
    for (let x = 0; x < w; x++) {
      const y = Math.round(2 + Math.sin(x * 0.09) * 1.5 + Math.sin(x * 0.031) * 2);
      paint.box(x, 0, 1, y + 1, "#8be4e5");
      paint.box(x, y + 1, 1, 1, "#eaffff");
    }
    // Rock shelves close in from both banks as the pond narrows.
    for (let y = dive; y < floor; y += 9 + rand() * 14) {
      const reachIn = w * (0.02 + 0.075 * ((y - dive) / (floor - dive))) * (0.5 + rand());
      const side = rand() > 0.5 ? 0 : w;
      paint.oval(side, y, reachIn, 7 + rand() * 9, "#0419234d");
      if (rand() > 0.4) paint.oval(side, y - 7, reachIn * 0.7, 2, "#2d86702e");
    }
    // Below the floor the pond is cut open, so the trace lab sits in the bank.
    for (let x = 0; x < w; x++) {
      const y = floor + Math.round(Math.sin(x * 0.05) * 2 + Math.sin(x * 0.13) * 1.2 + 3);
      paint.box(x, y, 1, total - y, "#0b1d1c");
      paint.box(x, y, 1, 3, "#3c8a63");
      paint.box(x, y + 3, 1, 2 + rand() * 4, "#1b4a3c");
    }
    for (let i = 0; i < (w * (total - floor)) / 420; i++) {
      const y = floor + 14 + rand() * (total - floor - 16);
      paint.oval(rand() * w, y, 1 + rand() * 4, 1 + rand() * 2, ["#13302c", "#183a33", "#091614"][i % 3]);
    }

    const rightward = w > 300;
    path = [
      [0, 0.5],
      // Behind the problem card, clear of the eggs.
      [at(root.querySelector("#sheets .lead"), 1), rightward ? 0.8 : 1],
      [dive * 0.9, rightward ? 0.8 : 1],
      ...depths.slice(0, 3).map((el, i) => [at(el), rightward ? (i % 2 ? 0.26 : 0.72) : 0.82]),
    ];
    const box2 = chest.getBoundingClientRect();
    chestAt = { x: (box2.left + box2.width / 2) / S, y: floor + 3 };
    path.push([floor, (chestAt.x - 46) / w]);
    fish = Array.from({ length: Math.round((w * floor) / 26000) }, (_, i) => ({
      y: at(depths[0], 0) + rand() * (floor - at(depths[0], 0) - 60),
      v: 0.08 + rand() * 0.14,
      from: rand() * 6,
      size: 2 + Math.floor(rand() * 3),
      koi: i % 5 === 0,
    }));
    weeds = Array.from({ length: Math.round(w / 9) }, () => {
      const left = rand() > 0.6;
      const d = rand() ** 2 * (left ? 0.07 : rightward ? 0.3 : 0.1);
      return { x: w * (left ? d : 1 - d), tall: 30 + (1 - d * 3) * rand() * 210, shade: rand() };
    });
    // Fish keep to the half of the pond without text.
    for (const f of fish) {
      const i = depths.findLastIndex((el) => f.y >= at(el, 0));
      f.mid = w * (rightward ? (i === 1 ? 0.26 : 0.74) : 0.5);
      f.swing = w * (rightward ? 0.15 : 0.4);
    }
    if (!rightward) fish = fish.filter((f) => depths.some((el) => f.y < at(el, 0.12) && f.y > at(el, 0)));
    if (!frog.x) frog.x = w / 2;
    lid = 0;
  }

  function draw(t) {
    const cam = (canvas.getBoundingClientRect().top - root.getBoundingClientRect().top) / S;
    c.drawImage(back, 0, -Math.round(cam));
    for (const f of fish) {
      const x = f.mid + Math.sin(t * f.v + f.from) * f.swing;
      const y = f.y - cam + Math.sin(t + f.from) * 2;
      if (y < -9 || y > h + 9) continue;
      const deep = f.y / floor;
      const color = f.koi ? "#ff9a5c" : deep > 0.6 ? "#3f8f9c" : "#2b8fa3";
      const way = Math.sign(Math.cos(t * f.v + f.from)) || 1;
      oval(x, y, f.size + 2, f.size / 1.6, color);
      const tail = Math.round(Math.sin(t * 7 + f.from));
      box(x - way * (f.size + 4) - 1, y - 2 + tail, 3, 4, color);
      box(x + way * f.size, y - 1, 1, 1, "#061f2b");
      if (f.koi) box(x - 1, y - 1, 3, 1, "#fff1e4");
    }
    for (const weed of weeds) {
      for (let i = 0; i < weed.tall; i += 3) {
        const y = floor + 3 - i - cam;
        if (y < -4 || y > h) continue;
        const x = weed.x + Math.sin(t * 0.9 + i * 0.05 + weed.x) * (i / weed.tall) * 6;
        box(x, y, 2, 3, weed.shade > 0.5 ? "#1f7a62" : "#155c55");
        if (i % 12 === 0) box(x + (i % 24 ? 2 : -3), y, 3, 2, weed.shade > 0.5 ? "#3ca66a" : "#1f7a62");
      }
    }

    // The frog keeps pace with the reader and turns around when they scroll back up.
    const pace = cam + h * (w > 300 ? 0.45 : 0.8);
    const landing = clamp((cam + h - floor) / (h * 0.1), 0, 1);
    const y = Math.min(lerp(pace, floor - 12, landing), floor - 12);
    let i = 1;
    while (i < path.length - 1 && y > path[i][0]) i++;
    const k = clamp((y - path[i - 1][0]) / (path[i][0] - path[i - 1][0]), 0, 1);
    const x = lerp(path[i - 1][1], path[i][1], k * k * (3 - 2 * k)) * w;
    const near = calm ? 1 : 0.12;
    const dx = (x - frog.x) * near;
    const dy = (y - frog.y) * near;
    frog.x += dx;
    frog.y += dy;
    frog.speed = lerp(frog.speed, Math.hypot(dx, dy), 0.2);
    if (frog.speed > 0.4) {
      const turn = Math.atan2(dy, dx) - frog.angle;
      frog.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.18;
    }
    frog.phase += 0.05 + Math.min(frog.speed, 6) * 0.05;
    const bob = Math.sin(t * 1.6) * 2;
    if (frog.y - cam > -40 && frog.y - cam < h + 40)
      swimmer(c, frog.x, frog.y - cam + bob, frog.angle, (1 + Math.sin(frog.phase)) / 2);

    if (!calm && bubbles.length < 50 && Math.random() < 0.02 + frog.speed * 0.08)
      bubbles.push({ x: frog.x + Math.random() * 8 - 4, y: frog.y, r: Math.random() * 2.4 + 0.6 });
    for (let j = bubbles.length - 1; j >= 0; j--) {
      const b = bubbles[j];
      b.y -= 0.7 + b.r * 0.3;
      const bx = b.x + Math.sin(b.y * 0.1) * 2;
      if (b.y < cam - 5 || b.y > cam + h + 200 || (w <= 300 && b.y < frog.y - 45)) bubbles.splice(j, 1);
      else {
        oval(bx, b.y - cam, b.r, b.r, "#bdf3f655");
        box(bx - b.r / 2, b.y - cam - b.r / 2, 1, 1, "#f4ffff");
      }
    }

    // The full explanation is a chest. It opens only for a frog that swims all the way down.
    const cy = chestAt.y - cam;
    if (cy > -30 && cy < h + 60) {
      lid = lerp(lid, frog.y > floor - 60 ? 1 : 0, calm ? 1 : 0.08);
      const cx = chestAt.x;
      if (lid > 0.1)
        for (let j = 0; j < 26; j++) {
          const rise = (t * 9 + j * 7) % 44;
          box(cx - 14 + ((j * 13) % 29), cy - 18 - rise * lid, 1, 2, rise > 26 ? "#b9fc5c66" : "#e6ffb0");
        }
      box(cx - 19, cy - 17, 38, 18, "#191736");
      box(cx - 18, cy - 16, 36, 16, "#a8652f");
      box(cx - 18, cy - 16, 36, 3 + lid * 3, lid > 0.3 ? "#dcff8f" : "#c98242");
      for (const s of [-14, 11]) box(cx + s, cy - 16, 3, 16, "#f0bd4f");
      box(cx - 3, cy - 12, 6, 6, "#f0bd4f");
      box(cx - 1, cy - 10, 2, 3, "#191736");
      const up = Math.round(lid * 9);
      box(cx - 19, cy - 26 - up, 38, 10 - lid * 3, "#191736");
      box(cx - 17, cy - 25 - up, 34, 8 - lid * 3, "#c98242");
      for (const s of [-14, 11]) box(cx + s, cy - 25 - up, 3, 8 - lid * 3, "#f0bd4f");
    }
  }
  return run(canvas, build, draw);
}

// Every catalog problem is one egg. Sheets regroup the same eggs, so overlaps stay visible.
export function spawn(canvas, label, slugs, pick) {
  const c = canvas.getContext("2d");
  const rand = random(77);
  const eggs = new Map(
    slugs.map((slug) => [slug, { slug, x: rand() * 600, y: rand() * 400, vx: 0, vy: 0, seed: rand() * 9 }]),
  );
  const opened = new Set();
  let rows = [];
  let groups = [];
  let size = 16;
  let chosen;
  let pointer;
  let width, height;
  const [egg, paint] = sheet(7, 7);
  const [lit, glow] = sheet(7, 7);
  for (const [g, jelly, rim, yolk] of [
    [paint, "#8fe0e6", "#c4f5f5", "#0b3a44"],
    [glow, "#b9fc5c", "#f3ffd9", "#092e31"],
  ]) {
    const b = brush(g);
    b.oval(3, 3, 3.4, 3, rim);
    b.oval(3, 3, 2.4, 2, jelly);
    b.box(2, 2, 3, 3, yolk);
    b.box(2, 2, 1, 1, "#ffffff");
  }

  function wrap(topic) {
    const lines = [""];
    for (const word of topic.split(" ")) {
      const next = (lines.at(-1) + " " + word).trim();
      if (next.length > 13 && lines.at(-1)) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    return lines;
  }
  function layout() {
    canvas.parentElement.style.height = "";
    height = canvas.parentElement.clientHeight;
    const byTopic = Map.groupBy(rows, ([, topic]) => topic);
    c.font = "650 12px Man, sans-serif";
    // Largest spacing whose clusters still fit the canvas.
    for (size = 32; size >= 8; size--) {
      groups = [];
      let line = [];
      let x = 0;
      let y = 0;
      let row = 0;
      const close = () => {
        const tall = Math.max(...line.map((g) => g.r)) * 2;
        const gap = Math.max(0, (width - x) / line.length);
        line.forEach((g, i) => {
          g.x += gap * (i + 0.5);
          g.y = y + tall / 2 + 4;
          g.text = y + tall + 20;
          g.row = row;
        });
        row++;
        y += tall + 14 + 15 * Math.max(...line.map((g) => g.lines.length)) + 12;
        line = [];
        x = 0;
      };
      for (const [topic, items] of byTopic) {
        const r = size * 0.6 * Math.sqrt(items.length) + size * 0.3;
        const lines = wrap(topic);
        const wide = Math.max(2 * r, ...lines.map((l) => c.measureText(l).width)) + 14;
        if (x + wide > width && line.length) close();
        const g = { items, lines, r, x: x + wide / 2 };
        line.push(g);
        groups.push(g);
        x += wide;
      }
      if (line.length) close();
      if (y < height - 16) {
        const slack = (height - 16 - y) / row;
        for (const g of groups) {
          g.y += slack * (g.row + 0.5);
          g.text += slack * (g.row + 0.5);
        }
        break;
      }
      // Even the smallest eggs overflow: make the nursery taller.
      if (size === 8) canvas.parentElement.style.height = (height = Math.ceil(y + 16)) + "px";
    }
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.imageSmoothingEnabled = false;
    const placed = new Set();
    for (const g of groups)
      g.items.forEach(([slug], i) => {
        const e = eggs.get(slug);
        const r = size * 0.6 * Math.sqrt(i + 0.35);
        e.tx = g.x + r * Math.cos(i * 2.39996);
        e.ty = g.y + r * Math.sin(i * 2.39996);
        e.in = true;
        placed.add(slug);
      });
    // Problems outside the sheet settle in a line along the bottom.
    const rest = [...eggs.values()].filter((e) => !placed.has(e.slug));
    rest.forEach((e, i) => {
      e.in = false;
      e.tx = ((i + 0.5) / rest.length) * width;
      e.ty = height - 6;
    });
    if (calm) for (const e of eggs.values()) [e.x, e.y] = [e.tx, e.ty];
  }
  function build() {
    width = canvas.clientWidth;
    layout();
  }
  function closest() {
    let best;
    let near = size * 0.9;
    if (pointer)
      for (const e of eggs.values()) {
        const d = Math.hypot(e.x - pointer.x, e.y - pointer.y);
        if (e.in && d < near) [best, near] = [e, d];
      }
    return best;
  }
  function draw(t) {
    c.clearRect(0, 0, width, height);
    c.font = "650 12px Man, sans-serif";
    c.textAlign = "center";
    c.fillStyle = "#073036";
    for (const g of groups) g.lines.forEach((l, i) => c.fillText(l, g.x, g.text + i * 15));
    for (const e of eggs.values()) {
      if (!calm) {
        let ax = (e.tx - e.x) * 0.05;
        let ay = (e.ty - e.y + Math.sin(t * 1.4 + e.seed) * 1.2) * 0.05;
        if (pointer && e.in) {
          const dx = e.x - pointer.x;
          const dy = e.y - pointer.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 46 && d > size * 0.7) {
            ax += (dx / d) * (46 - d) * 0.018;
            ay += (dy / d) * (46 - d) * 0.018;
          }
        }
        e.vx = (e.vx + ax) * 0.8;
        e.vy = (e.vy + ay) * 0.8;
        e.x += e.vx;
        e.y += e.vy;
      }
      if (!e.in) continue;
      const mine = e.slug === chosen;
      if (opened.has(e.slug) && !mine) {
        // Opened problems hatch.
        const u = Math.max(2, Math.round(size / 7));
        for (let i = 0; i < 6; i++) {
          c.fillStyle = "#092e31";
          const thick = i < 3 ? 3 : 1;
          c.fillRect(
            Math.round(e.x + (i - 2) * u),
            Math.round(e.y + (i > 2 ? Math.sin(t * 9 + i + e.seed) * u : 0) - (thick * u) / 2),
            u,
            thick * u,
          );
        }
        continue;
      }
      const s = size * (mine ? 1.35 : 0.98);
      c.drawImage(mine ? lit : egg, Math.round(e.x - s / 2), Math.round(e.y - s / 2), s, s);
    }
  }
  const queue = run(canvas, build, draw);
  canvas.addEventListener("pointermove", (event) => {
    pointer = { x: event.offsetX, y: event.offsetY };
    const e = closest();
    canvas.style.cursor = e ? "pointer" : "";
    label.hidden = !e;
    if (e) {
      label.textContent = rows.find(([slug]) => slug === e.slug)[2];
      label.style.left = clamp(e.x, 90, width - 90) + "px";
      label.style.top = e.y - size + "px";
    }
  });
  canvas.addEventListener("pointerleave", () => {
    pointer = undefined;
    label.hidden = true;
  });
  canvas.addEventListener("click", (event) => {
    pointer = { x: event.offsetX, y: event.offsetY };
    const e = closest();
    if (e) pick(e.slug);
  });
  return {
    show(next) {
      rows = next;
      if (width) layout();
      queue();
    },
    choose(slug) {
      chosen = slug;
      opened.add(slug);
      queue();
    },
  };
}

export function night(canvas) {
  const c = canvas.getContext("2d");
  const { box, oval, line } = brush(c);
  const hop = new Image();
  hop.src = "_trace/hop.svg";
  let w, h, back, shore, wide;
  let nod = 0;
  function build() {
    const S = cell();
    w = canvas.width = Math.ceil(canvas.clientWidth / S);
    h = canvas.height = Math.ceil(canvas.clientHeight / S);
    wide = w > 300;
    shore = Math.round(h * (wide ? 0.68 : 0.82));
    // Below the reeds the night thins into morning for the next section.
    const bank = Math.round(h * (wide ? 0.88 : 0.93));
    const [image, b] = sheet(w, h);
    back = image;
    const rand = random(902);
    gradient(b, w, h, [
      [0, "#0b1d1c"],
      [h * 0.16, "#0b1836"],
      [shore, "#2b4c78"],
      [shore + 1, "#163456"],
      [bank, "#14304f"],
      [lerp(bank, h, 0.55), "#f0a48c"],
      [h, "#cdeeff"],
    ]);
    const p = brush(b);
    for (let i = 0; i < w / 3; i++) {
      const x = rand() * w;
      const y = h * (0.05 + rand() * 0.48);
      if (y > h * (wide ? 0.16 : 0.08) && (!wide || x < w * 0.5)) continue;
      p.box(x, y, 1, 1, i % 4 ? "#7fa0c8" : "#ffffff");
    }
    const mx = w * (wide ? 0.6 : 0.2);
    const my = h * (wide ? 0.17 : 0.71);
    p.oval(mx, my, 15, 15, "#fff3cf");
    p.oval(mx + 5, my - 4, 3, 2, "#eadba9");
    p.oval(mx - 6, my + 4, 4, 3, "#eadba9");
    for (let x = 0; x < w; x++)
      for (const [k, color] of ["#223f66", "#17304f"].entries()) {
        const rise = (13 + 6 * Math.sin(x * 0.03 + k * 2) + 4 * Math.sin(x * 0.083 + k)) * (1.5 - k * 0.6);
        p.box(x, shore - rise, 1, rise, color);
      }
    for (let y = shore + 2; y < bank; y += 2) {
      const spread = 5 + (y - shore) * 0.22;
      p.box(mx - spread * rand(), y, spread * (0.6 + rand()), 1, "#fff3cf99");
      for (let i = 0; i < w / 70; i++) p.box(rand() * w, y, 3 + rand() * 12, 1, "#3a608c66");
    }
    for (let i = 0; i < w / 4; i++) {
      const x = rand() * w;
      const tall = 6 + Math.abs(x / w - 0.5) ** 2 * 170 * rand();
      p.box(x, bank + 4 - tall, 2, tall + rand() * 8, i % 2 ? "#0a1a2c" : "#0f2a35");
      if (i % 5 === 0) p.box(x - 1, bank - tall - 1, 3, 7, "#5b4030");
    }
  }
  function draw(t) {
    c.drawImage(back, 0, 0);
    nod = calm ? 0 : nod * 0.9;
    const k = wide ? (h * 0.58) / 70 : (h * 0.26) / 70;
    const ox = w * (wide ? 0.8 : 0.72);
    const oy = shore + (h - shore) * (wide ? 0.42 : 0.35);
    const X = (u) => ox + u * k;
    const Y = (v) => oy + v * k;
    const blob = (u, v, a, b, color) => oval(X(u), Y(v), a * k, b * k, color);
    const sway = Math.sin(t * 0.8) * 0.5;
    // Heron. The natural interviewer, if you are a frog.
    for (const [u, foot] of [[3, 1], [9, 10]]) {
      line(X(u), Y(-26), X(foot), Y(0), Math.max(0.5, k * 0.5), "#c79a55");
      for (let r = 0; r < 3; r++) box(X(foot) - 6 - r * 4, Y(0) + r * 2, 13 + r * 8, 1, "#6d93bd88");
    }
    for (let i = 0; i <= 10; i++) blob(lerp(0, 22, i / 10), lerp(-33, -24, i / 10), lerp(9, 2, i / 10), lerp(8, 2, i / 10), "#8ba6bf");
    for (let i = 0; i <= 8; i++) blob(lerp(6, 24, i / 8), lerp(-32, -22, i / 8), lerp(6, 1.5, i / 8), lerp(5, 1.5, i / 8), "#4d6685");
    blob(-5, -30, 3, 6, "#e6eef3");
    const head = [-7 + sway - nod * 4, -63 + nod * 9];
    for (let i = 0; i <= 26; i++) {
      const s = i / 26;
      const q = 1 - s;
      const u = q ** 3 * -3 + 3 * q * q * s * -20 + 3 * q * s * s * 12 + s ** 3 * head[0];
      const v = q ** 3 * -33 + 3 * q * q * s * -44 + 3 * q * s * s * -50 + s ** 3 * head[1];
      blob(u, v, lerp(3.4, 2.3, s), lerp(3.4, 2.3, s), i % 5 === 3 && i < 20 ? "#a9bdcd" : "#dfe9ef");
    }
    blob(head[0], head[1], 4.6, 3.6, "#f1f6f8");
    line(X(head[0] - 1), Y(head[1] - 2.5), X(head[0] + 11), Y(head[1] + 1), k * 0.7, "#14213a");
    for (let i = 0; i < 22 * k; i++)
      box(X(head[0] - 4) - i, Y(head[1] + 0.5) + i * (0.1 + nod * 0.3) - (1 - i / (22 * k)) * k, 1, Math.max(1, 2.4 * k * (1 - i / (22 * k))), "#f2a63b");
    if (calm || t % 4.2 > 0.14) {
      box(X(head[0] - 2.4), Y(head[1] - 1), Math.max(2, k * 1.4), Math.max(2, k * 1.4), "#ffd84a");
      box(X(head[0] - 2.4), Y(head[1] - 1), Math.max(1, k * 0.8), Math.max(1, k * 0.8), "#14213a");
    }
    const px = X(-44);
    const py = Y(4);
    oval(px, py + 3, 20, 5, "#0a1c30");
    oval(px, py, 20, 5, "#4f9a52");
    oval(px, py - 1, 18, 3, "#7dc75c");
    if (hop.complete) c.drawImage(hop, Math.round(px - 12), Math.round(py - 18 - nod * 2), 24, 19);
    for (let i = 0; i < 9; i++) {
      const fx = w * (0.45 + 0.06 * i) + Math.sin(t * 0.5 + i * 2) * 14;
      const fy = shore - 8 + Math.sin(t * 0.7 + i * 5) * 16;
      if (Math.sin(t * 1.7 + i * 3) > -0.2) box(fx, fy, 1, 1, "#e8ff9a");
    }
  }
  const queue = run(canvas, build, draw);
  hop.onload = queue;
  return () => {
    nod = 1;
    queue();
  };
}

// The name stands in the pond at sunrise, with a reflection that ripples row by row.
export function wordmark(canvas) {
  const c = canvas.getContext("2d");
  const { box } = brush(c);
  const hop = new Image();
  hop.src = "_trace/hop.svg";
  let w, h, back, letters, shore, tops;
  let aim = 0.5;
  const frog = { x: 0, from: 0, to: 0, k: 1 };
  function build() {
    const S = cell();
    w = canvas.width = Math.ceil(canvas.clientWidth / S);
    h = canvas.height = Math.ceil(canvas.clientHeight / S);
    shore = Math.round(h * 0.64);
    const [image, b] = sheet(w, h);
    back = image;
    gradient(b, w, h, [
      [0, "#cdeeff"],
      [shore * 0.5, "#ffe3c4"],
      [shore, "#ffb99a"],
      [shore + 1, "#8fd6dc"],
      [h, "#3fb2c4"],
    ]);
    const [type, p] = sheet(w, shore);
    let px = 40;
    p.font = `800 ${px}px Bric`;
    px *= (w * 0.9) / p.measureText("LeetNudge").width;
    p.font = `800 ${px}px Bric`;
    p.textAlign = "center";
    p.fillText("LeetNudge", w / 2, shore + 1);
    const data = p.getImageData(0, 0, w, shore);
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < shore && data.data[(y * w + x) * 4 + 3] > 120;
    const [out, d] = sheet(w, shore);
    const o = brush(d);
    tops = new Array(w).fill(shore);
    for (let x = 0; x < w; x++)
      for (let y = 0; y < shore; y++) {
        if (solid(x, y)) {
          tops[x] = Math.min(tops[x], y);
          const deep = over(x, y, clamp((y - shore * 0.45) / (shore * 0.55), 0, 1));
          o.box(x, y, 1, 1, !solid(x, y - 1) || !solid(x, y - 2) ? "#e9ffb8" : deep ? "#77cc4b" : "#b9fc5c");
        } else if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y + 1) || solid(x, y - 1)) o.box(x, y, 1, 1, "#0d3b3c");
      }
    letters = out;
    frog.x = frog.from = frog.to = w * aim;
  }
  const ground = (x) => Math.min(...tops.slice(clamp(Math.round(x) - 5, 0, w - 6), Math.round(x) + 6));
  function draw(t) {
    c.drawImage(back, 0, 0);
    c.globalAlpha = 0.5;
    for (let y = 0; y < h - shore; y++) {
      const from = shore - 1 - Math.floor(y * 1.35);
      if (from < 0) break;
      c.drawImage(letters, 0, from, w, 1, Math.round(Math.sin(y * 0.55 + t * 2.2) * (0.6 + y * 0.09)), shore + y, w, 1);
    }
    c.globalAlpha = 1;
    c.drawImage(letters, 0, 0);
    for (let x = 0; x < w; x += 2) box(x, shore + (Math.sin(x * 0.2 + t * 2) > 0 ? 0 : 1), 2, 1, "#f2ffff");
    const goal = w * aim;
    if (frog.k >= 1 && Math.abs(goal - frog.x) > 16) {
      Object.assign(frog, { from: frog.x, to: frog.x + clamp(goal - frog.x, -52, 52), k: 0 });
    }
    frog.k = calm ? 1 : Math.min(1, frog.k + 0.05);
    frog.x = lerp(frog.from, frog.to, frog.k);
    const y = lerp(ground(frog.from), ground(frog.to), frog.k) - Math.sin(frog.k * Math.PI) * 18;
    if (hop.complete) c.drawImage(hop, Math.round(frog.x - 12), Math.round(y - 17), 24, 19);
  }
  const queue = run(canvas, build, draw);
  hop.onload = queue;
  document.fonts.load("800 40px Bric").then(() => {
    build();
    queue();
  });
  canvas.addEventListener("pointermove", (event) => {
    aim = clamp(event.offsetX / canvas.clientWidth, 0.08, 0.92);
    queue();
  });
}

export function ripples(canvas) {
  const c = canvas.getContext("2d");
  const rings = [];
  let S, w, h;
  const add = (x, y, size = 16) => {
    if (rings.length < 24 && !calm) rings.push({ x: x / S, y: y / S, r: 1, size });
  };
  run(
    canvas,
    () => {
      S = cell();
      w = canvas.width = Math.ceil(canvas.clientWidth / S);
      h = canvas.height = Math.ceil(canvas.clientHeight / S);
    },
    () => {
      c.clearRect(0, 0, w, h);
      if (Math.random() < 0.025) add(Math.random() * w * S, (0.56 + Math.random() * 0.4) * h * S, 9);
      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.r += 0.35;
        if (ring.r > ring.size) {
          rings.splice(i, 1);
          continue;
        }
        c.globalAlpha = 1 - ring.r / ring.size;
        c.fillStyle = "#f2ffff";
        for (let a = 0; a < 6.28; a += 1 / ring.r)
          c.fillRect(Math.round(ring.x + Math.cos(a) * ring.r), Math.round(ring.y + Math.sin(a) * ring.r * 0.36), 1, 1);
      }
      c.globalAlpha = 1;
    },
  );
  let last = 0;
  canvas.parentElement.addEventListener("pointermove", (event) => {
    const r = canvas.getBoundingClientRect();
    const y = event.clientY - r.top;
    if (y > r.height * 0.52 && event.timeStamp - last > 130) {
      add(event.clientX - r.left, y, 10);
      last = event.timeStamp;
    }
  });
  return add;
}
