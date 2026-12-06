import { LABEL_META, type Label } from "@/lib/labels";
import { cn } from "@/lib/utils";

interface LabelChipProps {
  label: Label;
  size?: "sm" | "md";
  className?: string;
}

export function LabelChip({ label, size = "md", className }: LabelChipProps) {
  const meta = LABEL_META[label];
  const Icon = meta.icon;

  return (
    <span
      style={{
        backgroundColor: meta.softVar,
        color: meta.fgVar,
        borderColor: `color-mix(in srgb, ${meta.colorVar} 30%, transparent)`,
      }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-chip)] border font-medium whitespace-nowrap",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm",
        className
      )}
    >
      <Icon
        className={size === "sm" ? "size-3.5 shrink-0" : "size-4 shrink-0"}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}
