import { cn } from "@/lib/utils";
import { BrandMark } from "@/components/shared/brand-mark";

interface AppLogoProps {
  className?: string;
  size?: "sm" | "default" | "lg";
  showLabel?: boolean;
  labelSubtitle?: string;
}

export function AppLogo({
  className,
  size = "default",
  showLabel = true,
  labelSubtitle,
}: AppLogoProps) {
  const sizeMap = {
    sm: { box: "h-8 w-8", text: "text-base", sub: "text-[8px]" },
    default: { box: "h-9 w-9", text: "text-lg", sub: "text-[9px]" },
    lg: { box: "h-10 w-10", text: "text-xl", sub: "text-[10px]" },
  };

  const currentSize = sizeMap[size];

  return (
    <div className={cn("inline-flex items-center gap-2.5 group select-none", className)}>
      <BrandMark
        title={showLabel ? undefined : "libra25"}
        className={cn("shadow-xs transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none", currentSize.box)}
      />

      {showLabel && (
        <div className="flex flex-col leading-tight">
          <span
            className={cn(
              "font-display font-extrabold tracking-tight text-foreground",
              currentSize.text
            )}
          >
            libra25
          </span>
          {labelSubtitle && (
            <span
              className={cn(
                "font-semibold uppercase tracking-widest text-muted-foreground -mt-0.5",
                currentSize.sub
              )}
            >
              {labelSubtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
