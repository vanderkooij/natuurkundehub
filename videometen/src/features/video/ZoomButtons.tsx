import { Maximize, Minus, Plus } from "lucide-react";
import type { ReactNode } from "react";

import { useVideoZoom } from "@/features/video/ZoomState";
import { FIT_VIEW, MAX_ZOOM, zoomAt, ZOOM_STEP, type Size } from "@/features/video/videoView";

/**
 * Zoomknoppen in de hoek van het beeld, voor wie geen wiel of tweede vinger
 * heeft (digibord). Passend staat er alleen de +, zodat er zo min mogelijk van
 * de video bedekt is.
 */
export function ZoomButtons({ stage, box }: { stage: Size; box: Size }) {
  const { view, setView } = useVideoZoom();
  const zoomed = view.zoom > 1;
  const step = (factor: number) =>
    setView((v) => zoomAt(v, factor, stage.w / 2, stage.h / 2, stage, box));

  return (
    <div
      className="absolute right-3 top-3 flex flex-col items-center gap-1"
      // Een tik op de knoppen is geen klik op de video.
      onPointerDown={(e) => e.stopPropagation()}
    >
      <ZoomButton label="Inzoomen" onClick={() => step(ZOOM_STEP)} disabled={view.zoom >= MAX_ZOOM}>
        <Plus className="size-5" />
      </ZoomButton>
      {zoomed ? (
        <>
          <ZoomButton label="Uitzoomen" onClick={() => step(1 / ZOOM_STEP)}>
            <Minus className="size-5" />
          </ZoomButton>
          <ZoomButton label="Hele video passend in beeld" onClick={() => setView(FIT_VIEW)}>
            <Maximize className="size-5" />
          </ZoomButton>
          <span className="pointer-events-none rounded bg-black/55 px-1.5 py-0.5 font-mono text-[11px] text-white">
            {view.zoom.toLocaleString("nl-NL", { maximumFractionDigits: 1 })}×
          </span>
        </>
      ) : null}
    </div>
  );
}

function ZoomButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-10 items-center justify-center rounded-md border border-white/25 bg-black/55 text-white hover:bg-black/75 disabled:opacity-40"
    >
      {children}
    </button>
  );
}
