import { useEffect, useId, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { VariableFontCursorProximity } from "@/components/ui/variable-font-cursor-proximity";

type Geo = { W: number; H: number; R: number; D: number; RB: number; S: number; CY: number; slots: number[]; span: number };

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const smooth = (t: number) => t * t * (3 - 2 * t);
const reach = (s: number, rb: number, by: number) => Math.sqrt(Math.max((s + rb) ** 2 - (s - by) ** 2, 1));
const hexRgb = (s: string): [number, number, number] => {
  const h = s.trim().replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mixRgb = (a: number[], b: number[], t: number) =>
  `${Math.round(a[0] + (b[0] - a[0]) * t)} ${Math.round(a[1] + (b[1] - a[1]) * t)} ${Math.round(a[2] + (b[2] - a[2]) * t)}`;

function pillPath(W: number, H: number, R: number) {
  const x0 = 1;
  const y0 = 1;
  const x1 = Math.max(W - 1, x0 + 4);
  const y1 = Math.max(H - 2, y0 + 4);
  const r = Math.min(R, (x1 - x0) / 2 - 0.5, (y1 - y0) / 2 - 0.5);
  const n = (v: number) => v.toFixed(2);
  return (
    `M${n(x0 + r)} ${n(y0)}H${n(x1 - r)}` +
    `A${n(r)} ${n(r)} 0 0 1 ${n(x1)} ${n(y0 + r)}` +
    `V${n(y1 - r)}A${n(r)} ${n(r)} 0 0 1 ${n(x1 - r)} ${n(y1)}` +
    `H${n(x0 + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x0)} ${n(y1 - r)}` +
    `V${n(y0 + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x0 + r)} ${n(y0)}Z`
  );
}

const wide = () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;

function socketPath(g: Geo, bx: number, rb: number, sL: number, sR: number) {
  const { W, H, R, CY: by } = g;
  const x0 = 1;
  const x1 = W - 1;
  const y0 = 0;
  const y1 = H - 2;
  const wing = (s: number, side: number) => {
    const L = s + rb;
    const sx = bx + side * reach(s, rb, by);
    return { sx, tx: sx + ((bx - sx) / L) * s, ty: s + ((by - s) / L) * s };
  };
  const A = wing(sL, -1);
  const B = wing(sR, 1);
  const a0 = Math.atan2(A.ty - by, A.tx - bx);
  const a1 = Math.atan2(B.ty - by, B.tx - bx);
  let sweep = ((a0 - a1) * 180) / Math.PI;
  while (sweep < 0) sweep += 360;
  const large = sweep > 180 ? 1 : 0;
  const n = (v: number) => v.toFixed(2);
  return (
    `M${n(x0)} ${n(y0 + R)}A${n(R)} ${n(R)} 0 0 1 ${n(x0 + R)} ${n(y0)}` +
    `L${n(clamp(A.sx, x0 + R, x1 - R))} ${n(y0)}` +
    `A${n(sL)} ${n(sL)} 0 0 1 ${n(A.tx)} ${n(A.ty)}` +
    `A${n(rb)} ${n(rb)} 0 ${large} 0 ${n(B.tx)} ${n(B.ty)}` +
    `A${n(sR)} ${n(sR)} 0 0 1 ${n(clamp(B.sx, x0 + R, x1 - R))} ${n(y0)}` +
    `L${n(x1 - R)} ${n(y0)}A${n(R)} ${n(R)} 0 0 1 ${n(x1)} ${n(y0 + R)}` +
    `L${n(x1)} ${n(y1 - R)}A${n(R)} ${n(R)} 0 0 1 ${n(x1 - R)} ${n(y1)}` +
    `L${n(x0 + R)} ${n(y1)}A${n(R)} ${n(R)} 0 0 1 ${n(x0)} ${n(y1 - R)}Z`
  );
}

export type MeniscusItem = {
  id: string;
  label: string;
  accent: string;
  icon: ReactNode;
};

export function MeniscusTabBar({
  items,
  value,
  onChange,
  height = 72,
  stiffness = 140,
  liquid = 1,
  plateHi = "#123440",
  plateLo = "#081c24",
  iconOff = "#93b5bf",
  iconOn = "#06181e",
  theme = "dark",
  className = "",
  containerRef,
}: {
  items: MeniscusItem[];
  value: number;
  onChange: (index: number) => void;
  height?: number;
  stiffness?: number;
  liquid?: number;
  plateHi?: string;
  plateLo?: string;
  iconOff?: string;
  iconOn?: string;
  theme?: "dark" | "light";
  className?: string;
  containerRef?: RefObject<HTMLElement | null>;
}) {
  const palette = theme === "light"
    ? { hi: "#fbfcfb", lo: "#e4ebe6", off: "#5c6b64", on: "#102017" }
    : { hi: plateHi, lo: plateLo, off: iconOff, on: iconOn };
  const uid = useId().replace(/:/g, "");
  const dockRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const beadRef = useRef<HTMLSpanElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const geo = useRef<Geo>({ W: 0, H: height, R: 17, D: 56, RB: 35, S: 17, CY: 0, slots: [], span: 80 });
  const motion = useRef({ x: 0, v: 0, target: 0, dragging: false, raf: 0, last: 0 });
  const drag = useRef({ pid: -1, startX: 0, suppress: false });
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const accents = useRef(items.map((item) => hexRgb(item.accent)));
  valueRef.current = value;
  onChangeRef.current = onChange;
  accents.current = items.map((item) => hexRgb(item.accent));

  useEffect(() => {
    const dock = dockRef.current;
    const path = pathRef.current;
    const bead = beadRef.current;
    if (!dock || !path || !bead) return;
    const g = geo.current;
    const m = motion.current;
    const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const paint = () => {
      const vertical = wide();
      const q = clamp(m.v / 1100, -1, 1) * (m.dragging ? 0.5 : 1) * liquid;
      const mag = Math.abs(q);
      const sx = 1 + 0.07 * mag;
      if (vertical) {
        path.setAttribute("d", pillPath(g.W, g.H, g.R || 22));
        bead.style.margin = "0px";
        bead.style.left = "50%";
        bead.style.top = "0px";
        bead.style.transform = `translate3d(-50%, ${m.x.toFixed(2)}px, 0) translateY(-50%) scale(${sx.toFixed(3)}, ${(1 / sx).toFixed(3)})`;
      } else {
        const lean = 0.4 * liquid;
        const sL = clamp(g.S * (1 + 0.06 * mag + lean * q), g.S * 0.55, g.S * 2.1);
        const sR = clamp(g.S * (1 + 0.06 * mag - lean * q), g.S * 0.55, g.S * 2.1);
        path.setAttribute("d", socketPath(g, m.x, g.RB, sL, sR));
        bead.style.margin = "";
        bead.style.left = "0px";
        bead.style.top = "";
        bead.style.transform = `translate3d(${m.x.toFixed(2)}px,0,0) scale(${sx.toFixed(3)},${(1 / sx).toFixed(3)})`;
      }
      const tabs = tabRefs.current;
      let near = 0;
      let nd = Infinity;
      tabs.forEach((tab, i) => {
        if (!tab || g.slots[i] == null) return;
        const dx = Math.abs(m.x - g.slots[i]);
        if (dx < nd) {
          nd = dx;
          near = i;
        }
        tab.style.setProperty("--mn-t", smooth(clamp(1 - dx / (g.span * 0.55), 0, 1)).toFixed(3));
      });
      const side = m.x >= (g.slots[near] ?? 0) ? 1 : -1;
      const other = clamp(near + side, 0, tabs.length - 1);
      const mix = other === near ? 0 : clamp(Math.abs(m.x - (g.slots[near] ?? 0)) / g.span, 0, 1);
      const glow = mixRgb(accents.current[near] ?? [249, 115, 22], accents.current[other] ?? accents.current[near] ?? [249, 115, 22], mix);
      dock.style.setProperty("--glow-rgb", glow);
      dock.style.setProperty("--glow", `rgb(${glow})`);
    };

    const run = () => {
      if (m.raf) return;
      m.last = performance.now();
      m.raf = requestAnimationFrame(loop);
    };

    const loop = (now: number) => {
      m.raf = 0;
      const dt = Math.min((now - m.last) / 1000, 1 / 30);
      m.last = now;
      const K = m.dragging ? 900 : stiffness;
      const C = m.dragging ? 52 : 1.62 * Math.sqrt(stiffness);
      let step = dt;
      while (step > 0) {
        const h = Math.min(step, 1 / 60);
        m.v += (-K * (m.x - m.target) - C * m.v) * h;
        m.x += m.v * h;
        step -= h;
      }
      paint();
      if (Math.abs(m.x - m.target) > 0.05 || Math.abs(m.v) > 0.6 || m.dragging) run();
      else {
        m.x = m.target;
        m.v = 0;
        paint();
      }
    };

    const jump = (to: number) => {
      m.target = to;
      if (reduced() && !m.dragging) {
        m.x = to;
        m.v = 0;
        paint();
        return;
      }
      run();
    };

    const measure = (animate: boolean) => {
      const rect = dock.getBoundingClientRect();
      const W = rect.width;
      const H = rect.height;
      if (W < 40 || H < 30) return;
      const vertical = wide();
      const tabs = tabRefs.current.filter(Boolean) as HTMLButtonElement[];
      g.slots = tabs.map((tab) => {
        const box = tab.getBoundingClientRect();
        if (!vertical) return box.left - rect.left + box.width / 2;
        const icon = tab.querySelector(".mn-icon");
        if (!icon) return box.top - rect.top + box.height * 0.36;
        const mark = icon.getBoundingClientRect();
        return mark.top - rect.top + mark.height / 2;
      });
      g.span = g.slots.length > 1 ? Math.abs(g.slots[1] - g.slots[0]) : vertical ? H : W;
      g.W = W;
      g.H = H;
      g.CY = 0;
      if (vertical) {
        g.R = 26;
        g.D = 46;
        g.S = 12;
        g.RB = 28;
      } else {
        g.R = Math.min(22, Math.max(20, (H - 4) / 2 - 6));
        let D = Math.min(H * 0.68, g.span * 0.72);
        const room = Math.max((g.slots[0] ?? 40) - g.R - 8, 18);
        for (let i = 0; i < 4; i++) {
          const hw = reach(D * 0.22, D / 2 + 6, g.CY);
          if (hw <= room) break;
          D *= room / Math.max(hw, 1);
        }
        g.D = Math.max(Math.round(D), 30);
        g.S = g.D * 0.22;
        g.RB = g.D / 2 + 6;
      }
      const svg = path.ownerSVGElement;
      svg?.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg?.setAttribute("preserveAspectRatio", "none");
      dock.style.setProperty("--dock-r", `${g.R.toFixed(1)}px`);
      dock.style.setProperty("--bead-d", `${g.D}px`);
      dock.style.setProperty("--bead-cy", `${g.CY}px`);
      dock.style.setProperty("--mn-rise", vertical ? "0px" : `${(H / 2 - g.CY).toFixed(1)}px`);
      const slot = g.slots[clamp(valueRef.current, 0, g.slots.length - 1)] ?? g.slots[0] ?? (vertical ? H / 2 : W / 2);
      if (animate) jump(slot);
      else {
        m.x = m.target = slot;
        m.v = 0;
        paint();
      }
      dock.classList.add("is-ready");
    };

    const mark = (index: number) => {
      tabRefs.current.forEach((tab, i) => {
        if (!tab) return;
        const on = i === index;
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
      });
    };

    mark(valueRef.current);
    measure(false);
    const observer = new ResizeObserver(() => measure(false));
    observer.observe(dock);
    const media = window.matchMedia("(min-width: 1024px)");
    const onMedia = () => measure(true);
    media.addEventListener("change", onMedia);

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      drag.current.pid = event.pointerId;
      drag.current.startX = wide() ? event.clientY : event.clientX;
      drag.current.suppress = false;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== drag.current.pid) return;
      const vertical = wide();
      const point = vertical ? event.clientY : event.clientX;
      if (!m.dragging && Math.abs(point - drag.current.startX) < 7) return;
      if (!m.dragging) {
        m.dragging = true;
        drag.current.suppress = true;
        dock.classList.add("is-dragging");
        dock.setPointerCapture(event.pointerId);
      }
      event.preventDefault();
      const origin = vertical ? dock.getBoundingClientRect().top : dock.getBoundingClientRect().left;
      const first = g.slots[0] ?? 0;
      const last = g.slots[g.slots.length - 1] ?? (vertical ? g.H : g.W);
      m.target = clamp(point - origin, first, last);
      run();
    };
    const release = (event: PointerEvent) => {
      if (event.pointerId !== drag.current.pid) return;
      drag.current.pid = -1;
      if (!m.dragging) return;
      m.dragging = false;
      dock.classList.remove("is-dragging");
      let near = 0;
      let nd = Infinity;
      g.slots.forEach((slot, i) => {
        const dist = Math.abs(m.target - slot);
        if (dist < nd) {
          nd = dist;
          near = i;
        }
      });
      onChangeRef.current(near);
      window.setTimeout(() => {
        drag.current.suppress = false;
      }, 0);
    };

    dock.addEventListener("pointerdown", onPointerDown);
    dock.addEventListener("pointermove", onPointerMove);
    dock.addEventListener("pointerup", release);
    dock.addEventListener("pointercancel", release);

    return () => {
      observer.disconnect();
      media.removeEventListener("change", onMedia);
      if (m.raf) cancelAnimationFrame(m.raf);
      m.raf = 0;
      dock.removeEventListener("pointerdown", onPointerDown);
      dock.removeEventListener("pointermove", onPointerMove);
      dock.removeEventListener("pointerup", release);
      dock.removeEventListener("pointercancel", release);
    };
  }, [items.length, liquid, stiffness]);

  useEffect(() => {
    const dock = dockRef.current;
    const g = geo.current;
    const m = motion.current;
    if (!dock || !g.slots.length) return;
    tabRefs.current.forEach((tab, i) => {
      if (!tab) return;
      const on = i === value;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    const slot = g.slots[clamp(value, 0, g.slots.length - 1)];
    if (slot == null) return;
    m.target = slot;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      m.x = slot;
      m.v = 0;
    }
    if (!m.raf) {
      m.last = performance.now();
      const tick = (now: number) => {
        m.raf = 0;
        const dt = Math.min((now - m.last) / 1000, 1 / 30);
        m.last = now;
        const K = stiffness;
        const C = 1.62 * Math.sqrt(stiffness);
        let step = dt;
        while (step > 0) {
          const h = Math.min(step, 1 / 60);
          m.v += (-K * (m.x - m.target) - C * m.v) * h;
          m.x += m.v * h;
          step -= h;
        }
        const path = pathRef.current;
        const bead = beadRef.current;
        if (path && bead) {
          const vertical = wide();
          const q = clamp(m.v / 1100, -1, 1) * liquid;
          const mag = Math.abs(q);
          const sx = 1 + 0.07 * mag;
          if (vertical) {
            path.setAttribute("d", pillPath(g.W, g.H, g.R || 22));
            bead.style.margin = "0px";
            bead.style.left = "50%";
            bead.style.top = "0px";
            bead.style.transform = `translate3d(-50%, ${m.x.toFixed(2)}px, 0) translateY(-50%) scale(${sx.toFixed(3)}, ${(1 / sx).toFixed(3)})`;
          } else {
            const lean = 0.4 * liquid;
            const sL = clamp(g.S * (1 + 0.06 * mag + lean * q), g.S * 0.55, g.S * 2.1);
            const sR = clamp(g.S * (1 + 0.06 * mag - lean * q), g.S * 0.55, g.S * 2.1);
            path.setAttribute("d", socketPath(g, m.x, g.RB, sL, sR));
            bead.style.margin = "";
            bead.style.left = "0px";
            bead.style.top = "";
            bead.style.transform = `translate3d(${m.x.toFixed(2)}px,0,0) scale(${sx.toFixed(3)},${(1 / sx).toFixed(3)})`;
          }
          let near = 0;
          let nd = Infinity;
          tabRefs.current.forEach((tab, i) => {
            if (!tab) return;
            const dx = Math.abs(m.x - (g.slots[i] ?? 0));
            if (dx < nd) {
              nd = dx;
              near = i;
            }
            tab.style.setProperty("--mn-t", smooth(clamp(1 - dx / (g.span * 0.55), 0, 1)).toFixed(3));
          });
          const side = m.x >= (g.slots[near] ?? 0) ? 1 : -1;
          const other = clamp(near + side, 0, items.length - 1);
          const mix = other === near ? 0 : clamp(Math.abs(m.x - (g.slots[near] ?? 0)) / g.span, 0, 1);
          const glow = mixRgb(accents.current[near] ?? [249, 115, 22], accents.current[other] ?? [249, 115, 22], mix);
          dock.style.setProperty("--glow-rgb", glow);
          dock.style.setProperty("--glow", `rgb(${glow})`);
        }
        if (Math.abs(m.x - m.target) > 0.05 || Math.abs(m.v) > 0.6) m.raf = requestAnimationFrame(tick);
        else {
          m.x = m.target;
          m.v = 0;
        }
      };
      m.raf = requestAnimationFrame(tick);
    }
  }, [value, items.length, liquid, stiffness]);

  useLayoutEffect(() => {
    if (!wide()) return;
    const dock = dockRef.current;
    const bead = beadRef.current;
    const path = pathRef.current;
    const g = geo.current;
    if (!dock || !bead || !path || !g.W) return;
    const slot = g.slots[clamp(value, 0, Math.max(g.slots.length - 1, 0))] ?? g.H / 2;
    path.setAttribute("d", pillPath(g.W, g.H, g.R || 26));
    bead.style.margin = "0px";
    bead.style.left = "50%";
    bead.style.top = "0px";
    bead.style.transform = `translate3d(-50%, ${slot.toFixed(2)}px, 0) translateY(-50%)`;
  });

  return (
    <div
      ref={dockRef}
      className={`mn-dock ${className}`}
      data-theme={theme}
      style={{ height, ["--icon-off" as string]: palette.off, ["--icon-on" as string]: palette.on }}
    >
      <span className="mn-cast" aria-hidden="true" />
      <svg className="mn-skin" aria-hidden="true" overflow="visible" preserveAspectRatio="none" viewBox={`0 0 ${geo.current.W || 360} ${height}`}>
        <defs>
          <linearGradient id={`${uid}-plate`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={palette.hi} />
            <stop offset="1" stopColor={palette.lo} />
          </linearGradient>
          <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.06" />
          </linearGradient>
        </defs>
        <path ref={pathRef} fill={`url(#${uid}-plate)`} stroke={`url(#${uid}-rim)`} strokeWidth="1" />
      </svg>
      <span ref={beadRef} className="mn-bead" aria-hidden="true" />
      <div className="mn-tabs" role="tablist" aria-label="DealRadar">
        {items.map((item, index) => (
          <button
            key={item.id}
            ref={(node) => {
              tabRefs.current[index] = node;
            }}
            type="button"
            role="tab"
            aria-selected={index === value}
            tabIndex={index === value ? 0 : -1}
            className="mn-tab"
            style={{ ["--acc" as string]: item.accent }}
            onClick={() => {
              if (drag.current.suppress) return;
              onChange(index);
            }}
            onKeyDown={(event) => {
              const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
              if (!step && event.key !== "Home" && event.key !== "End") return;
              event.preventDefault();
              const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : index + step;
              onChange((next + items.length) % items.length);
            }}
          >
            <span className="mn-icon">{item.icon}</span>
            <span className="mn-label">
              <VariableFontCursorProximity
                containerRef={containerRef ?? dockRef}
                fromFontVariationSettings="'wght' 400"
                toFontVariationSettings="'wght' 800"
                radius={65}
                falloff="exponential"
              >
                {item.label}
              </VariableFontCursorProximity>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
