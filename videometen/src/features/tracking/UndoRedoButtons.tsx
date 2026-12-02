import { Redo2, Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useTracking } from "@/features/tracking/TrackingState";
import { cn } from "@/lib/utils";

/**
 * Knoppen Ongedaan maken / Opnieuw voor de meetpunten. Staan zowel in de
 * meetbalk (Meten) als in de kop van het videovenster (Analyseren), zodat ook
 * een iPad zonder toetsenbord een stap terug kan; Ctrl+Z werkt daar niet.
 * Met een vinger 44 px groot.
 */
export function UndoRedoButtons({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const { history } = useTracking();
  const size = compact ? "h-7 w-7" : "h-8 w-8";

  const btn = (enabled: boolean) =>
    cn(
      size,
      "border-(--border-solid) text-(--text-secondary) pointer-coarse:h-11 pointer-coarse:w-11",
      enabled ? "hover:border-(--accent) hover:text-(--accent)" : "opacity-40",
    );

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className={btn(history.canUndo)}
            onClick={history.undo}
            disabled={!history.canUndo}
            aria-label="Ongedaan maken"
          >
            <Undo2 className="size-4 pointer-coarse:size-5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Ongedaan maken (Ctrl+Z)</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className={btn(history.canRedo)}
            onClick={history.redo}
            disabled={!history.canRedo}
            aria-label="Opnieuw doen"
          >
            <Redo2 className="size-4 pointer-coarse:size-5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Opnieuw doen (Ctrl+Y)</TooltipContent>
      </Tooltip>
    </div>
  );
}
