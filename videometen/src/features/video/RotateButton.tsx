import { RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useRotateVideo } from "@/features/video/useRotateVideo";

/** Voor een video die op zijn kant staat: elke klik is een kwartslag rechtsom. */
export function RotateButton() {
  const rotate = useRotateVideo();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1.5 border-(--border-solid) px-2 text-[12px] text-(--text-secondary) hover:border-(--accent) hover:text-(--accent) pointer-coarse:h-10 pointer-coarse:px-3"
          onClick={rotate}
        >
          <RotateCw className="size-3.5" /> Draaien
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        Video een kwartslag draaien. Schaal, assen en meetpunten draaien mee.
      </TooltipContent>
    </Tooltip>
  );
}
