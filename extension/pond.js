// One pixel scene for both the sidebar horizon and the interactive Two Sum pond.
export function paintPond(canvas) {
  const c = canvas.getContext("2d");
  function paint() {
    const w = (canvas.width = Math.max(
      190,
      Math.round(canvas.clientWidth / (canvas.clientWidth > 700 ? 2.5 : 1.65)),
    ));
    const h = (canvas.height = Math.max(30, Math.round((canvas.clientHeight * w) / canvas.clientWidth)));
    if (!canvas.clientWidth) return;
    const y0 = Math.floor(h * 0.49);
    let state = 1989;
    const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
    function box(x, y, width, height, color) {
      c.fillStyle = color;
      c.fillRect(Math.round(x), Math.round(y), Math.ceil(width), Math.ceil(height));
    }
    function oval(x, y, a, b, color) {
      for (let i = -b; i <= b; i++) {
        const r = Math.floor(a * Math.sqrt(1 - (i * i) / (b * b)));
        box(x - r, y + i, 2 * r + 1, 1, color);
      }
    }
    // Bands of cloud over the far bank.
    box(0, 0, w, h, "#cdeeff");
    for (let i = 0; i < 32; i++) {
      const x = rand() * w,
        y = rand() * y0 * 0.82,
        a = rand() * 16 + 5;
      if (Math.abs(x - w / 2) < w * 0.21 && y < y0 * 0.68) continue;
      box(x - a, y, a * 3, 1, "#f4fdff");
      for (let j = 0; j < 4; j++)
        oval(x + rand() * a, y - 2, Math.ceil(rand() * a * 0.65), Math.ceil(rand() * 4), "#f4fdff");
    }
    for (let k = 0; k < 3; k++) {
      for (let x = 0; x < w; x++) {
        const d = Math.abs(x / w - 0.5) * 2;
        const ridge =
          (0.23 +
            0.17 * Math.sin(x * 0.048 + k * 2) +
            0.12 * Math.cos(x * 0.091 + 2 * k) +
            0.06 * Math.sin(x * 0.19)) *
          y0;
        const rise = Math.floor((ridge + 0.25 * y0) * (0.21 + d * d) * (1 - k * 0.24) + rand() * 1.7);
        box(x, y0 - rise, 1, rise + 1, ["#99d7ed", "#6ebfcb", "#4baca7"][k]);
      }
    }
    box(0, y0, w, h, "#68ced8");
    for (let y = y0; y < h; y++) {
      const t = (y - y0) / (h - y0);
      box(0, y, w, 1, ["#b6eeee", "#8be4e5", "#70d9df", "#5bcfd9", "#4bc3d1"][Math.floor(t * 5)]);
      for (let i = 0; i < w / 38; i++)
        box(rand() * w, y, rand() * 11 + 2, 1, rand() > 0.55 ? "#e1ffff77" : "#218ca629");
    }
    for (let i = 0; i < w / 4; i++) {
      const x = rand() * w,
        y = y0 - 1 + rand() * 3;
      oval(x, y - 1, Math.ceil(rand() * 7 + 2), Math.ceil(rand() * 4 + 1), "#39978c");
      box(x, y + 2, rand() * 9 + 1, 1, "#effed7");
    }
    function tree(x, y, size) {
      box(x - 1, y - size, 2, size, "#24565b");
      for (let j = 0; j < 5; j++) {
        const a = Math.max(2, Math.floor(size * (0.32 - j * 0.04)));
        const b = Math.max(2, Math.round(a * 0.8));
        oval(x, y - size * (0.45 + j * 0.2), a, b, "#186865");
        oval(x - 1, y - size * (0.45 + j * 0.2) - 1, a - 1, b - 1, j === 4 ? "#9ee177" : "#4bb883");
      }
    }
    for (const side of [0, 1]) {
      const px = (d) => (side ? w - 1 - d : d);
      for (let j = 0; j < 2; j++) {
        const a = w * (j ? 0.105 : 0.21),
          y = y0 + (h - y0) * (0.11 + j * 0.18);
        oval(px(0), y + 2, a + 4, 4, "#26989b");
        oval(px(0), y, a, 3, "#2d8670");
        oval(px(0), y - 2, a, 3, "#b1e973");
        for (let i = 0; i < a / 5; i++) {
          const d = rand() * a * 0.88;
          tree(px(d), y - 3, Math.floor((0.16 + rand() * 0.52) * (1 - (d / a) * 0.75) * y0) + 3);
        }
      }
    }
    for (let i = 0; i < w / 12; i++) {
      const x = rand() * w,
        y = y0 + rand() * (h - y0),
        r = 2 + Math.floor(rand() * 5);
      if (Math.abs(x - w * 0.5) < w * 0.34 && y < h * 0.89) continue;
      oval(x, y + 1, r, 2, "#188f92");
      oval(x, y, r, 2, "#7dd25a");
      box(x - r + 1, y - 1, r, 1, "#d2f276");
      if (rand() < 0.32) {
        box(x - 2, y - 3, 5, 2, "#ff86a9");
        box(x - 1, y - 4, 3, 2, "#fff0ef");
      }
    }
    for (let i = 0; i < w / 3; i++) {
      const x = rand() * w;
      const b = Math.round((Math.abs(x / w - 0.5) * 2) ** 6 * h * 0.3 + rand() * 3);
      const y = h - rand() * b;
      const height = rand() * b * 0.7;
      box(x, y - height, 2, height + b, ["#15565b", "#20866c", "#3ca66a"][i % 3]);
      if (i % 4 === 0) box(x, y - height - 3, 2, 5, "#f5af50");
    }
  }
  new ResizeObserver(paint).observe(canvas);
  paint();
}
