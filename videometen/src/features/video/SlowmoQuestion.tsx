import { Button } from "@/components/ui/button";
import { announceSlowmo } from "@/features/video/announceSlowmo";
import { SLOWMO_PRESETS } from "@/features/video/videoFile";
import { useVideo } from "@/features/video/VideoState";

/**
 * Stap 1 na het laden van een video: is dit slowmotion? Telefoons slaan een
 * slowmotion-opname (120/240 fps) op als gewone video van 30 fps; de fps-
 * detectie meet dan 30 en alle tijden zijn een factor 4 of 8 te lang. Daarom
 * is dit een verplichte vraag, groot in het midden van het beeld, en kun je
 * pas tracken als hij beantwoord is. Na het eerste meetpunt ligt de fps vast.
 */
export function SlowmoQuestion() {
  const { video, fpsAtFirstMeasurement, setCaptureFps, dismissSlowmo } = useVideo();
  if (!video || video.slowmoAnswered || fpsAtFirstMeasurement !== null) return null;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/45 p-4">
      <div
        role="dialog"
        aria-labelledby="slowmo-titel"
        className="w-full max-w-md rounded-xl border bg-(--bg-card) p-5 shadow-xl"
        style={{ borderColor: "var(--border-solid)" }}
      >
        <p className="font-mono text-[11px] font-semibold tracking-wide text-(--accent)">STAP 1</p>
        <h2 id="slowmo-titel" className="mt-1 text-[18px] font-bold text-(--text-primary)">
          Is deze video in slowmotion gefilmd?
        </h2>
        <p className="mt-1.5 text-[13px] leading-snug text-(--text-secondary)">
          Telefoons slaan slowmotion op als gewone video. Zonder deze keuze kloppen de tijden niet.
          Weet je het niet? Dan is het bijna altijd <strong>Nee</strong>.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Button variant="default" className="h-11 text-[14px]" onClick={dismissSlowmo} autoFocus>
            Nee
          </Button>
          {SLOWMO_PRESETS.map((p) => (
            <Button
              key={p}
              variant="outline"
              className="h-11 text-[14px]"
              onClick={() => {
                setCaptureFps(p, "user");
                announceSlowmo(p);
              }}
            >
              Ja, {p} fps
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
