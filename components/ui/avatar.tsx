import { getInitials } from "@/lib/utils";

export function Avatar({ name }: { name: string }) {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--via)] text-xs font-bold text-[#3d3205]">
      {getInitials(name)}
    </span>
  );
}
