
export type DividerMode = "vertical" | "horizontal";

export default function Divider({ mode }: { mode: DividerMode }) {
  const size = mode === "vertical" ? "w-px" : "h-px";
  return (
    <div className={`${size} bg-neutral-600 self-stretch`} />
  )
}

