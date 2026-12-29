import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";

const reduceMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = "cubic-bezier(.22,.72,.24,1)";

let appearance: ViewTransition | undefined;
// Whole-page snapshots are reserved for infrequent theme/language changes. Input,
// drag, audio transport and panel motion never wait for a snapshot.
export function changeAppearance(update: () => void) {
  if (
    reduceMotion() ||
    document.visibilityState !== "visible" ||
    !document.startViewTransition
  )
    return update();
  appearance?.skipTransition();
  const next = document.startViewTransition(() => flushSync(update));
  appearance = next;
  const done = () => {
    if (appearance === next) appearance = undefined;
  };
  void next.ready.catch(() => {});
  void next.finished.then(done, done);
}

// Hold only the exit frame, never a second interactive copy of the UI.
export function Presence({
  on,
  children,
}: {
  on: boolean;
  children: ReactNode;
}) {
  const last = useRef<ReactNode>(null);
  const [retained, retain] = useState(on);
  useLayoutEffect(() => {
    if (on) last.current = children;
  });
  useLayoutEffect(() => {
    if (on) {
      retain(true);
      return;
    }
    if (reduceMotion()) {
      retain(false);
      return;
    }
    const id = window.setTimeout(() => retain(false), 155);
    return () => clearTimeout(id);
  }, [on]);
  if (!on && !retained) return null;
  return (
    <div className="motionPresence" data-leaving={!on || undefined} inert={!on}>
      {on ? children : last.current}
    </div>
  );
}

export function MotionValue({
  value,
  children,
  className,
  decorative = false,
}: {
  value: string | number | boolean;
  children: ReactNode;
  className?: string;
  decorative?: boolean;
}) {
  const el = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);
  useLayoutEffect(() => {
    if (prev.current === value) return;
    prev.current = value;
    if (reduceMotion() || !el.current?.animate) return;
    const animation = el.current.animate(
      [
        { opacity: 0.45, translate: "0 3px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 165, easing: ease },
    );
    return () => animation.cancel();
  }, [value]);
  return (
    <span
      ref={el}
      className={"motionValue " + (className ?? "")}
      aria-hidden={decorative || undefined}
    >
      {children}
    </span>
  );
}

// Immediate filtering, with motion applied after React commits. Bound the number
// of animated items; run one scoped geometry read per item, not per frame.
export function useVoiceMotion(
  ref: RefObject<HTMLDivElement | null>,
  revision: string,
) {
  const previous = useRef<Map<string, { x: number; y: number }>>(new Map());
  const animations = useRef<Animation[]>([]);
  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;
    animations.current.forEach((a) => a.cancel());
    animations.current = [];
    const bounds = list.getBoundingClientRect();
    const nodes = [...list.querySelectorAll<HTMLElement>("[data-motion-voice]")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.right > bounds.left &&
          r.left < bounds.right &&
          r.bottom > bounds.top &&
          r.top < bounds.bottom
        );
      })
      .slice(0, 14);
    const old = previous.current;
    const now = new Map(
      nodes.map((el) => [
        el.dataset.motionVoice!,
        { x: el.offsetLeft, y: el.offsetTop },
      ]),
    );
    previous.current = now;
    if (!old.size || reduceMotion() || !list.animate) return;
    for (const [i, el] of nodes.entries()) {
      const key = el.dataset.motionVoice!,
        from = old.get(key),
        pos = now.get(key)!;
      const dx = from ? from.x - pos.x : 0,
        dy = from ? from.y - pos.y : 7;
      if (from && !dx && !dy) continue;
      const far = Math.abs(dx) + Math.abs(dy) > 95;
      animations.current.push(
        el.animate(
          [
            {
              opacity: from && !far ? 1 : 0.35,
              translate: far ? "0 8px" : dx + "px " + dy + "px",
            },
            { opacity: 1, translate: "0 0" },
          ],
          {
            duration: 235,
            delay: from ? 0 : Math.min(i * 14, 56),
            fill: "backwards",
            easing: ease,
          },
        ),
      );
    }
  }, [ref, revision]);
  useLayoutEffect(
    () => () => animations.current.forEach((a) => a.cancel()),
    [],
  );
}
