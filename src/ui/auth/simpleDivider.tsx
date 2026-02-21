
export type DividerMode = "vertical" | "horizontal";

export default function Divider({ mode }: { mode: DividerMode }) {
  const size = mode === "vertical" ? "w-px py-5" : "h-px px-5";
  return (
    <div className={`${size} bg-neutral-600 self-stretch`} />
  )
}

