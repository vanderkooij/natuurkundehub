/**
 * Volg één sleepbeweging via window-listeners, vanaf een pointerdown.
 *
 * Waarom een eigen helper: op een iPad kan Safari een sleepbeweging halverwege
 * overnemen (scrollen, zoomen, systeemgebaar). Dan komt er geen `pointerup`
 * maar een `pointercancel`. Wie alleen op `pointerup` luistert, blijft dan
 * "hangen" in een sleepactie. Deze helper sluit bij beide netjes af.
 *
 * Alleen events van dezelfde pointer (dezelfde vinger of muis) tellen mee,
 * zodat een tweede vinger een lopende sleepactie niet verstoort.
 */
export function trackPointerDrag(
  down: { pointerId: number },
  onMove: (ev: PointerEvent) => void,
  onEnd: (ev: PointerEvent, cancelled: boolean) => void,
): void {
  const id = down.pointerId;
  const move = (ev: PointerEvent) => {
    if (ev.pointerId === id) onMove(ev);
  };
  const end = (ev: PointerEvent) => {
    if (ev.pointerId !== id) return;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", end);
    onEnd(ev, ev.type === "pointercancel");
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
}
