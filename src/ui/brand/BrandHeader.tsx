import Image from "next/image";

type BrandSize = "hero" | "auth" | "compact";
type BrandHeaderProps = {
  size?: BrandSize;
};

const sizeConfig: Record<BrandSize, {
  logo: string;
  title: string;
  subtitle: string;
  gap: string;
}> = {
  hero: {
    logo: "w-[clamp(4rem,8vw,6rem)] h-[clamp(4rem,8vw,6rem)]",
    title: "text-[clamp(3rem,6vw,6rem)]",
    subtitle: "text-[clamp(0.9rem,1.2vw,1.1rem)]",
    gap: "gap-[clamp(1rem,2vw,2rem)]",
  },
  auth: {
    logo: "w-14 h-14",
    title: "text-4xl",
    subtitle: "text-xs",
    gap: "gap-4",
  },
  compact: {
    logo: "w-10 h-10",
    title: "text-4xl",
    subtitle: "hidden",
    gap: "gap-3",
  },
};

export default function BrandHeader({ size = "auth" }: BrandHeaderProps) {
  const config = sizeConfig[size];

  return (
    <div className="flex flex-col items-center space-y-3">
      <div className={`flex items-center ${config.gap}`}>
        <div className={`relative ${config.logo} shrink-0`}>
          <Image
            src="/logo.svg"
            alt="InsertScout Logo"
            fill
            className="object-contain"
            priority
          />
        </div>

        <h1
          className={`${config.title} font-semibold leading-none tracking-tight`}
        >
          InsertScout
        </h1>
      </div>

      {config.subtitle !== "hidden" && (
        <p
          className={`${config.subtitle} text-neutral-500 tracking-wider uppercase`}
        >
          T-DNA Insertion Mapping Platform
        </p>
      )}
    </div>
  );
}
