import { avatarColor, initial } from "./TodoList.utils";

export function Avatar({ id, name, size = "md" }: { id: string; name: string; size?: "sm" | "md" }) {
  const dimensions = size === "sm" ? "size-5 text-[10px]" : "size-8 text-sm";
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-semibold text-white ${dimensions} ${avatarColor(id)}`}
    >
      {initial(name)}
    </span>
  );
}
