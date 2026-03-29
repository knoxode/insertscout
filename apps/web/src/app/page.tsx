import Link from "next/link";
import BrandHeader from "@/ui/brand/BrandHeader";
import Aurora from "@/components/Aurora";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6 font-sans">

      {/* Background layer */}
      <div className="fixed inset-0 -z-10">
        <Aurora
          colorStops={["#5227FF", "#EA8A30", "#5227FF"]}
          amplitude={0.8}
          blend={0.95}
        />
      </div>
      <div className="max-w-2xl w-full text-center space-y-12">

        {/* Logo + Name + Subtitle */}
        < BrandHeader size="hero" />
        {/* Description */}
        <div className="space-y-4">
          <p className="text-neutral-400 text-lg leading-relaxed">
            Upload sequencing samples, align against curated or custom genome assemblies,
            and identify T-DNA insertion sites through a structured, reproducible workflow.
          </p>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">

          <Link
            href="/auth/register"
            className="
              px-6 py-3 rounded-lg
              bg-indigo-600 hover:bg-indigo-500
              text-white font-medium
              transition-colors
            "
          >
            Create Account
          </Link>

          <Link
            href="/auth/login"
            className="
              px-6 py-3 rounded-lg
              border border-neutral-700
              bg-neutral-900 hover:bg-neutral-800
              text-neutral-200 font-medium
              transition-colors
            "
          >
            Log In
          </Link>

        </div>

        {/* Footer Line */}
        <p className="text-sm text-neutral-600 pt-6">
          Designed for reproducible genomic research workflows.
        </p>

      </div>
    </div>
  );
}
