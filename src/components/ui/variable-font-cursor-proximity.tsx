import { useEffect, useRef, type RefObject } from "react";

type Falloff = "exponential" | "linear" | "gaussian";

type Props = {
  children: string;
  containerRef: RefObject<HTMLElement | null>;
  fromFontVariationSettings?: string;
  toFontVariationSettings?: string;
  radius?: number;
  falloff?: Falloff;
  className?: string;
};

function axisWeight(settings: string, fallback: number) {
  const match = settings.match(/wght['"]?\s+([\d.]+)/i);
  return match ? Number(match[1]) : fallback;
}

function influence(distance: number, radius: number, falloff: Falloff) {
  if (distance >= radius || radius <= 0) return 0;
  const t = distance / radius;
  if (falloff === "linear") return 1 - t;
  if (falloff === "gaussian") {
    const edge = Math.exp(-4.5);
    return (Math.exp(-4.5 * t * t) - edge) / (1 - edge);
  }
  const edge = Math.exp(-3.2);
  return (Math.exp(-3.2 * t) - edge) / (1 - edge);
}

export function VariableFontCursorProximity({
  children,
  containerRef,
  fromFontVariationSettings = "'wght' 400",
  toFontVariationSettings = "'wght' 800",
  radius = 70,
  falloff = "exponential",
  className,
}: Props) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const from = axisWeight(fromFontVariationSettings, 400);
  const to = axisWeight(toFontVariationSettings, 800);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = rootRef.current;
    const container = containerRef.current;
    if (!root || !container || !fine.matches || reduce.matches) return;

    const letters = [...root.querySelectorAll<HTMLSpanElement>("[data-vf]")];
    const weights = letters.map(() => from);
    let x = -1e5;
    let y = -1e5;
    let active = false;
    let raf = 0;

    const tick = () => {
      raf = 0;
      let moving = false;
      for (let i = 0; i < letters.length; i++) {
        const box = letters[i].getBoundingClientRect();
        const dist = Math.hypot(x - (box.left + box.width / 2), y - (box.top + box.height / 2));
        const target = from + (to - from) * (active ? influence(dist, radius, falloff) : 0);
        const next = weights[i] + (target - weights[i]) * 0.22;
        weights[i] = Math.abs(next - target) < 0.35 ? target : next;
        if (weights[i] !== target) moving = true;
        const value = weights[i].toFixed(1);
        letters[i].style.fontVariationSettings = `'wght' ${value}`;
        letters[i].style.fontWeight = value;
      }
      if (moving) raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      const box = root.getBoundingClientRect();
      const near = x >= box.left - radius && x <= box.right + radius && y >= box.top - radius && y <= box.bottom + radius;
      const settling = weights.some((weight) => Math.abs(weight - from) > 0.4);
      active = near;
      if (near || settling) wake();
    };
    const onLeave = () => {
      active = false;
      wake();
    };

    container.addEventListener("pointermove", onMove);
    container.addEventListener("pointerleave", onLeave);
    return () => {
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [containerRef, falloff, from, radius, to]);

  return (
    <span ref={rootRef} className={className ? `vf-prox ${className}` : "vf-prox"} aria-label={children}>
      <span aria-hidden className="vf-prox-reserve" style={{ fontVariationSettings: toFontVariationSettings, fontWeight: to }}>
        {children}
      </span>
      <span aria-hidden className="vf-prox-live">
        {Array.from(children).map((char, index) =>
          char === " " ? (
            <span key={index} className="whitespace-pre"> </span>
          ) : (
            <span key={index} data-vf="" className="whitespace-pre" style={{ fontVariationSettings: fromFontVariationSettings, fontWeight: from }}>
              {char}
            </span>
          ),
        )}
      </span>
    </span>
  );
}
