import { useEffect, useState } from "react";

const QUERY = "(pointer: coarse)";

/**
 * `true` als het primaire invoermiddel een vinger is (iPad, telefoon,
 * touchscreen zonder muis). Dan maken we sleepknoppen groter; met een muis
 * blijft alles op de compacte maat.
 */
export function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState(
    () => typeof window !== "undefined" && !!window.matchMedia?.(QUERY).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.(QUERY);
    if (!mq) return;
    const onChange = () => setCoarse(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return coarse;
}

/** Minimale straal (CSS-px) van een aanraakgebied: 44 px doorsnee, Apples richtlijn. */
export const TOUCH_HIT_RADIUS_CSS_PX = 22;
