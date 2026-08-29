import type { SceneParams } from "./types";

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  opacity: number;
}

interface Cloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  opacity: number;
}

interface FogBand {
  x: number;
  y: number;
  w: number;
  speed: number;
  alpha: number;
}

interface WindGust {
  x: number;
  y: number;
  len: number;
  speed: number;
  opacity: number;
}

interface BoltPoint {
  x: number;
  y: number;
}

interface BoltBranch {
  points: BoltPoint[];
}

interface Lightning {
  strike: BoltBranch[] | null;
  flash: number;
  strikeTimer: number;
  reStrike: number;
  strikesLeft: number;
  shake: number;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * Stateful weather scene renderer. Owns all particle systems and paints a full
 * frame into the given 2D context. Used both by the animated <WeatherScene>
 * (per-frame loop) and by the share-card exporter (single high-res frame).
 */
export class SceneRenderer {
  private w = 0;
  private h = 0;
  private params: SceneParams = {
    condition: "partly",
    intensity: 2,
    label: "",
    description: "",
    temperature: 14,
    clouds: 0.5,
    rain: 0.1,
    storm: 0,
    fog: 0,
    sun: 0.35,
    wind: 0.1,
    rainbow: false,
    palette: { skyTop: "#64748b", skyBottom: "#cbd5e1", accent: "#e2e8f0", isDark: false },
  };
  private rains: RainDrop[] = [];
  private clouds: Cloud[] = [];
  private fogs: FogBand[] = [];
  private gusts: WindGust[] = [];
  private lightning: Lightning = { strike: null, flash: 0, strikeTimer: rand(1.5, 4), reStrike: 0, strikesLeft: 0, shake: 0 };
  private puddles: { x: number; y: number; r: number; alpha: number }[] = [];

  seed(params: SceneParams, width: number, height: number) {
    this.params = params;
    this.w = width;
    this.h = height;
    this.lightning = { strike: null, flash: 0, strikeTimer: rand(1.5, 4), reStrike: 0, strikesLeft: 0, shake: 0 };

    this.clouds = [];
    const count = Math.round(params.clouds * 6 + 1);
    for (let i = 0; i < count; i++) {
      // Three depth strata: far (small/high/faint/slow) … near (large/low/bold/fast).
      const layer = count === 1 ? 1 : Math.floor((i / (count - 1)) * 3);
      const [scale, yRange, speedMul, opacityMul] =
        layer === 0
          ? [rand(0.55, 0.8), rand(height * 0.05, height * 0.18), 0.45, 0.65]
          : layer === 1
            ? [rand(0.8, 1.1), rand(height * 0.16, height * 0.3), 0.8, 0.9]
            : [rand(1.1, 1.6), rand(height * 0.28, height * 0.45), 1.2, 1.1];
      this.clouds.push({
        x: Math.random() * width,
        y: yRange,
        scale,
        speed: rand(-12, 16) * (0.35 + params.wind * 0.9) * speedMul,
        opacity: Math.min(1, (0.3 + params.clouds * 0.55) * opacityMul),
      });
    }

    this.rains = [];
    for (let i = 0; i < Math.round(params.rain * 160); i++) {
      this.rains.push({
        x: Math.random() * width,
        y: Math.random() * height,
        len: rand(10, 26),
        speed: rand(340, 620),
        opacity: rand(0.25, 0.6),
      });
    }

    this.fogs = [];
    if (params.fog > 0.03) {
      for (let i = 0; i < 4; i++) {
        this.fogs.push({
          x: Math.random() * width,
          y: height * rand(0.35, 0.85),
          w: width * rand(1.2, 2.2),
          speed: rand(-14, 14),
          alpha: rand(0.3, 0.7) * params.fog,
        });
      }
    }

    this.gusts = [];
    if (params.wind > 0.3 && params.rain < 0.4) {
      for (let i = 0; i < Math.round(params.wind * 8); i++) {
        this.gusts.push({
          x: Math.random() * width,
          y: rand(height * 0.2, height * 0.75),
          len: rand(40, 110),
          speed: rand(120, 220) * params.wind,
          opacity: rand(0.1, 0.28),
        });
      }
    }

    this.puddles =
      params.rain > 0.4
        ? Array.from({ length: 5 }, () => ({ x: Math.random() * width, y: height * rand(0.9, 0.97), r: rand(24, 70), alpha: 0.08 }))
        : [];
  }

  /** Paint one frame. dt = elapsed seconds since the previous frame (for motion). */
  draw(ctx: CanvasRenderingContext2D, dt: number, now: number) {
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.save();
    this.drawSky(ctx);
    this.drawRainbow(ctx);
    this.drawSun(ctx, now / 1000);
    this.drawClouds(ctx, dt);
    this.drawLightning(ctx, dt);
    this.drawFog(ctx, dt);
    this.drawWindGusts(ctx, dt);
    this.drawRain(ctx, dt);
    this.drawGround(ctx);
    ctx.restore();
  }

  /** Single deterministic high-res frame for export. */
  exportFrame(ctx: CanvasRenderingContext2D, params: SceneParams, width: number, height: number) {
    this.seed(params, width, height);
    this.draw(ctx, 0, 3000);
  }

  private drawSky(ctx: CanvasRenderingContext2D) {
    const g = ctx.createLinearGradient(0, 0, 0, this.h);
    g.addColorStop(0, this.params.palette.skyTop);
    g.addColorStop(1, this.params.palette.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.w, this.h);
  }

  private drawSun(ctx: CanvasRenderingContext2D, t: number) {
    const p = this.params;
    if (p.sun <= 0.04) return;
    const sx = this.w * 0.78;
    const sy = this.h * 0.18;
    // Slow breathing keeps the disc feeling alive without cheap spinning spokes.
    const breath = 1 + 0.025 * Math.sin(t * 1.3);
    const coreR = (20 + p.sun * 10) * breath;
    const bloom = (90 + p.sun * 140) * breath;

    // 1) Wide ambient bloom — the soft wash of light around the sun.
    const out = 1.04 * p.sun;
    const g1 = ctx.createRadialGradient(sx, sy, coreR * 0.35, sx, sy, bloom);
    g1.addColorStop(0, `rgba(255,243,182,${0.9 * out})`);
    g1.addColorStop(0.25, `rgba(255,232,140,${0.38 * out})`);
    g1.addColorStop(0.55, `rgba(255,219,120,${0.11 * out})`);
    g1.addColorStop(1, "rgba(255,219,120,0)");
    ctx.fillStyle = g1;
    ctx.fillRect(sx - bloom, sy - bloom, bloom * 2, bloom * 2);

    // 2) Corona halo — a faint luminous ring just outside the disc.
    if (p.sun > 0.45) {
      const hr = coreR * 2.5 * breath;
      const g2 = ctx.createRadialGradient(sx, sy, coreR * 1.05, sx, sy, hr);
      g2.addColorStop(0, `rgba(255,249,217,${0.32 * p.sun})`);
      g2.addColorStop(0.55, `rgba(255,238,172,${0.07 * p.sun})`);
      g2.addColorStop(1, "rgba(255,238,172,0)");
      ctx.fillStyle = g2;
      ctx.fillRect(sx - hr, sy - hr, hr * 2, hr * 2);
    }

    // 3) Core disc — hot white centre fading to warm honey at the rim.
    const g3 = ctx.createRadialGradient(sx, sy, 1, sx, sy, coreR);
    g3.addColorStop(0, "#fffef8");
    g3.addColorStop(0.55, "#fff7cf");
    g3.addColorStop(0.9, "#fde68a");
    g3.addColorStop(1, "rgba(251,191,36,0)");
    ctx.beginPath();
    ctx.arc(sx, sy, coreR, 0, Math.PI * 2);
    ctx.fillStyle = g3;
    ctx.fill();

    // 4) Faint cinematic anamorphic streak across the sun on the brightest days.
    if (p.sun > 0.7 && (p.condition === "clear" || p.condition === "sunny")) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(t * 0.02);
      const streak = (len: number, alpha: number, thin: number) => {
        const off = -len / 2;
        const g = ctx.createLinearGradient(off, 0, len / 2, 0);
        g.addColorStop(0, `rgba(255,244,199,0)`);
        g.addColorStop(0.5, `rgba(255,244,199,${alpha})`);
        g.addColorStop(1, `rgba(255,244,199,0)`);
        ctx.fillStyle = g;
        ctx.fillRect(off, -thin / 2, len, thin);
      };
      streak(this.w * 1.4, 0.11 * p.sun, 6);
      streak(this.w * 1.4, 0.08 * p.sun, 2);
      ctx.restore();
    }
  }

  private drawCloudShape(ctx: CanvasRenderingContext2D, c: Cloud) {
    const p = this.params;
    ctx.save();
    ctx.translate(c.x, c.y);
    // Shrink clouds on narrow canvases so they never dominate the scene.
    const u = Math.min(1, Math.max(0.28, this.w / 880));
    ctx.scale(c.scale * u, c.scale * u);
    ctx.globalAlpha = Math.min(1, c.opacity);

    // Tint by climate: warm white on bright days, slate grey in rain, leaden in storms.
    let top = "#f8fafc";
    let bottom = "#cbd5e1";
    if (p.rain > 0.15) {
      top = "#94a3b8";
      bottom = "#64748b";
    }
    if (p.storm > 0.3) {
      top = "#64748b";
      bottom = "#475569";
    }
    if (p.rain > 0.55 && p.storm < 0.5) {
      top = "#8a97ad";
      bottom = "#5b677c";
    }
    if (p.sun > 0.75 && p.storm < 0.2) {
      top = "#ffffff";
      bottom = "#dfe6f7";
    }

    // One continuous silhouette (base + top puffs) so there are no seam lines.
    ctx.beginPath();
    ctx.ellipse(0, 5, 108, 34, 0, 0, Math.PI * 2);
    const puffs: [number, number, number][] = [
      [-94, 10, 20],
      [-68, 0, 32],
      [-42, -16, 38],
      [-14, -24, 44],
      [-15, -36, 28],
      [26, -20, 42],
      [54, -8, 34],
      [80, 4, 26],
      [-2, 12, 46],
    ];
    for (const [x, y, r] of puffs) {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }

    const grad = ctx.createLinearGradient(0, -40, 0, 36);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    ctx.fillStyle = grad;
    ctx.shadowColor = "rgba(2,6,23,0.35)";
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 7;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Soft sunlit crown.
    ctx.beginPath();
    ctx.ellipse(-22, -30, 46, 13, -0.45, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fill();

    ctx.restore();
  }

  private drawClouds(ctx: CanvasRenderingContext2D, dt: number) {
    const p = this.params;
    const span = this.w + 320;
    for (const c of this.clouds) {
      c.x += c.speed * dt * 0.35;
      if (c.x > this.w + 200) c.x -= span;
      if (c.x < -200) c.x += span;
      this.drawCloudShape(ctx, c);
    }
    if (p.clouds > 0.55) {
      // Soft threat-gradient rather than a flat dark wash.
      const a = (p.clouds - 0.55) * 0.45 * (0.5 + p.rain * 0.5);
      const g = ctx.createLinearGradient(0, 0, 0, this.h);
      g.addColorStop(0, `rgba(15,23,42,${a})`);
      g.addColorStop(1, `rgba(15,23,42,${a * 0.35})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.w, this.h);
    }
  }

  private drawFog(ctx: CanvasRenderingContext2D, dt: number) {
    for (const f of this.fogs) {
      f.x += f.speed * dt * 0.4;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.w);
      g.addColorStop(0, `rgba(241,245,249,${f.alpha * 0.8})`);
      g.addColorStop(1, "rgba(241,245,249,0)");
      ctx.fillStyle = g;
      ctx.fillRect(f.x - f.w, f.y - f.w / 3, f.w * 2, f.w * 0.7);
      if (f.x > this.w + f.w) f.x = -f.w;
      if (f.x < -f.w) f.x = this.w + f.w;
    }
  }

  private drawRain(ctx: CanvasRenderingContext2D, dt: number) {
    const p = this.params;
    if (p.rain <= 0.02) return;
    const angle = (p.wind * 16 - 4) * (Math.PI / 180);
    ctx.strokeStyle = "rgba(148,163,184,0.55)";
    ctx.lineWidth = 1;
    for (const r of this.rains) {
      r.y += r.speed * dt;
      r.x += Math.tan(angle) * r.speed * dt * 0.5;
      if (r.y - r.len > this.h) {
        r.y = -r.len;
        r.x = Math.random() * this.w;
      }
      if (r.x > this.w + 20) r.x = -20;
      if (r.x < -20) r.x = this.w + 20;
      ctx.globalAlpha = r.opacity;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - Math.sin(angle) * r.len * 0.6, r.y + r.len);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const pd of this.puddles) {
      ctx.beginPath();
      ctx.ellipse(pd.x, pd.y, pd.r, pd.r * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(56,189,248,${pd.alpha})`;
      ctx.fill();
    }
  }

  private startStrike() {
    this.spawnBolt();
    this.lightning.flash = 1;
    this.lightning.strikesLeft = Math.random() < 0.35 ? 2 : 1;
    this.lightning.reStrike = rand(0.08, 0.15);
    this.lightning.shake = 1;
  }

  /** Grow a branching bolt from the top of the sky downward. */
  private spawnBolt() {
    const w = this.w;
    const h = this.h;
    const x0 = rand(w * 0.3, w * 0.7);
    const drift = rand(-1, 1) > 0 ? 1 : -1;
    const trunk: BoltPoint[] = [];
    const branches: BoltBranch[] = [];
    let x = x0;
    let y = 0;
    const steps = Math.ceil(rand(7, 12));
    for (let i = 0; i < steps; i++) {
      x += drift * Math.random() * w * 0.045 + rand(-1, 1) * w * 0.022;
      y += rand(0.048, 0.075) * h;
      trunk.push({ x, y });
      // Flick off a branch every so often.
      if (Math.random() < 0.38 && y < h * 0.55) {
        const pts: BoltPoint[] = [];
        let bx = x;
        let by = y;
        const blen = Math.ceil(rand(2, 6) * (0.5 + (i / steps) * 0.9));
        for (let j = 0; j < blen; j++) {
          bx += rand(-1, 1) * w * 0.032 + drift * Math.random() * w * 0.02;
          by += rand(0.03, 0.06) * h;
          pts.push({ x: bx, y: by });
        }
        branches.push({ points: pts });
      }
      if (y > h * 0.62) break;
    }
    this.lightning.strike = [{ points: trunk }, ...branches];
  }

  private renderBolt(ctx: CanvasRenderingContext2D, strike: BoltBranch[], flash: number) {
    if (!strike.length) return;
    const f = Math.min(1, Math.max(0, flash));
    if (f <= 0.01) return;

    // Bounding box → cold glow anchor.
    let x1 = this.w;
    let y1 = this.h;
    let x2 = 0;
    let y2 = 0;
    for (const b of strike)
      for (const pt of b.points) {
        if (pt.x < x1) x1 = pt.x;
        if (pt.y < y1) y1 = pt.y;
        if (pt.x > x2) x2 = pt.x;
        if (pt.y > y2) y2 = pt.y;
      }
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const rad = Math.max(this.w * 0.42, (x2 - x1) * 1.4);

    // Ambient blue-white glow around the discharge.
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    glow.addColorStop(0, `rgba(190,208,255,${0.24 * f})`);
    glow.addColorStop(0.6, `rgba(190,208,255,${0.08 * f})`);
    glow.addColorStop(1, "rgba(190,208,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);

    // Faint whole-sky lighting.
    ctx.fillStyle = `rgba(226,232,240,${0.1 * f})`;
    ctx.fillRect(0, 0, this.w, this.h);

    // Attach point flare.
    const ax = strike[0].points[0].x;
    const ay = strike[0].points[0].y;
    const flare = ctx.createRadialGradient(ax, ay, 0, ax, ay, this.w * 0.1);
    flare.addColorStop(0, `rgba(226,232,255,${0.5 * f})`);
    flare.addColorStop(1, "rgba(226,232,255,0)");
    ctx.fillStyle = flare;
    ctx.fillRect(ax - this.w * 0.1, ay - this.w * 0.1, this.w * 0.2, this.w * 0.2);

    // Three passes: wide soft halo → mid glow → thin hot core.
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const passes: [number, string][] = [
      [7, `rgba(148,172,255,${0.5 * f})`],
      [3, `rgba(201,212,254,${0.95 * f})`],
      [1.3, `rgba(255,255,255,${Math.min(1, f * 1.25)})`],
    ];
    for (const [width, color] of passes) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      for (const b of strike) {
        const pts = b.points;
        if (pts.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
    }
  }

  private drawLightning(ctx: CanvasRenderingContext2D, dt: number) {
    const p = this.params;
    if (p.storm <= 0.3) return;
    const l = this.lightning;

    // Screen shake for the whole storm frame.
    if (l.shake > 0) {
      l.shake = Math.max(0, l.shake - dt * 5);
      ctx.translate(rand(-2.5, 2.5) * l.shake, rand(-1.5, 1.5) * l.shake);
    }

    if (l.strike) {
      // The event is alive: decay the flash, perhaps re-strike once or twice.
      l.flash = Math.max(0, l.flash - dt * (l.flash + 0.4) * 2.2);
      l.reStrike -= dt;
      if (l.reStrike <= 0 && l.strikesLeft > 0 && l.flash > 0.06) {
        l.strikesLeft -= 1;
        this.spawnBolt();
        l.flash = Math.max(l.flash, 0.75);
        l.reStrike = rand(0.06, 0.14);
        l.shake = Math.max(l.shake, 0.6);
      }
      this.renderBolt(ctx, l.strike, l.flash);
      if (l.flash <= 0.01 && l.strikesLeft <= 0) {
        l.strike = null;
        l.strikeTimer = rand(1.8, 4.2) * (1.35 - p.storm);
      }
    } else {
      l.strikeTimer -= dt;
      if (l.strikeTimer <= 0 && Math.random() < 0.03 + p.storm * 0.05) {
        this.startStrike();
      }
    }
  }

  private drawWindGusts(ctx: CanvasRenderingContext2D, dt: number) {
    for (const g of this.gusts) {
      g.x += g.speed * dt;
      if (g.x - g.len > this.w) {
        g.x = -10;
        g.y = rand(this.h * 0.2, this.h * 0.75);
      }
      ctx.strokeStyle = `rgba(226,232,240,${g.opacity})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(g.x - g.len, g.y);
      ctx.bezierCurveTo(g.x - g.len * 0.6, g.y - 6, g.x - g.len * 0.3, g.y + 6, g.x, g.y);
      ctx.stroke();
    }
  }

  private drawRainbow(ctx: CanvasRenderingContext2D) {
    if (!this.params.rainbow) return;
    const cx = this.w * 0.32;
    const cy = this.h * 0.92;
    const radius = Math.min(this.w * 0.5, this.h * 0.85) * 0.62;
    const band = radius * 0.16;
    const colors = ["#f87171", "#fbbf24", "#4ade80", "#38bdf8", "#a78bfa"];
    for (let i = 0; i < colors.length; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius - band * i, Math.PI, Math.PI * 2);
      ctx.strokeStyle = colors[i];
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = band;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private drawGround(ctx: CanvasRenderingContext2D) {
    const gy = this.h;
    const g = ctx.createLinearGradient(0, gy - this.h * 0.12, 0, gy);
    g.addColorStop(0, "rgba(15,23,42,0)");
    g.addColorStop(1, `rgba(15,23,42,${this.params.palette.isDark ? 0.35 : 0.18})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, gy - this.h * 0.12, this.w, this.h * 0.12);
  }
}