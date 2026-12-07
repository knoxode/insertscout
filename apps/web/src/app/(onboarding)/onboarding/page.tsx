"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/panel";
import { ExternalLink } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import BrandHeader from "@/ui/brand/BrandHeader";
import { isOnboardingReview } from "@/lib/onboarding/review";

const SLIDES = {
  welcome: 0,
  tailPcrIntro: 1,
  webpageIntro: 4,
} as const;

function FigureFrame({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
      <div className="aspect-4/3 overflow-hidden rounded-xl bg-neutral-950/80 p-4">
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-contain object-center"
        />
      </div>
    </div>
  );
}

function OnboardingSlides() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reviewMode = isOnboardingReview(searchParams);
  const [api, setApi] = useState<CarouselApi | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!api) return;

    const updateIndex = () => setActiveIndex(api.selectedScrollSnap());
    updateIndex();

    api.on("select", updateIndex);
    api.on("reInit", updateIndex);

    return () => {
      api.off("select", updateIndex);
      api.off("reInit", updateIndex);
    };
  }, [api]);
  const [isCompleting, setIsCompleting] = useState(false);

  const handleEnterInsertScout = async () => {
    // Review mode is read-only: do not clear or rewrite the user's
    // onboarding state when a developer replays the slides.
    if (reviewMode) {
      router.push("/overview");
      return;
    }

    setIsCompleting(true);

    try {
      const res = await fetch("/api/onboarding/complete", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!res.ok) {
        throw new Error("Failed to mark onboarding as completed");
      }

      router.push("/overview");
    } catch (error) {
      console.error("Error completing onboarding:", error);
      setIsCompleting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-6 py-10 font-sans">
      <div
        className="
          w-full max-w-7xl lg:max-w-8xl
          rounded-3xl
          border border-white/15
          bg-white/5
          px-8 py-10
          shadow-2xl shadow-black/50
          backdrop-blur-2xl
          sm:px-12 sm:py-14
        "
      >
        <div className="mb-10">
          <BrandHeader size="compact" />
        </div>

        {reviewMode ? (
          <Alert variant="info" className="mb-6 rounded-xl px-4 py-3">
            Review mode — you are viewing the onboarding slides again. Your
            onboarding status will not change.
          </Alert>
        ) : null}

        <Carousel className="w-full" setApi={setApi}>
          <CarouselContent>
            <CarouselItem>
              <div className="flex min-h-[320px] flex-col items-center justify-center text-center space-y-6 px-4">
                <h1 className="text-3xl font-semibold tracking-tight text-chart-2">
                  Welcome to InsertScout
                </h1>

                <p className="max-w-2xl text-xl leading-relaxed text-neutral-400">
                  Identify T-DNA insertion sites from your TAIL-PCR nanopore
                  sequencing data through a structured, reproducible workflow.
                </p>
              </div>
            </CarouselItem>

            <CarouselItem>
              <div className="grid min-h-[360px] gap-8 px-4 md:grid-cols-[1.05fr_0.95fr] md:items-center">
                <FigureFrame
                  src="/thermocycler-pcr.svg"
                  alt="Thermocycler PCR schematic"
                />

                <div className="flex flex-col space-y-6 text-center md:items-start md:text-left">
                  <h1 className="text-3xl font-semibold tracking-tight text-chart-2 md:self-start">
                    What is TAIL-PCR?
                  </h1>

                  <p className="text-xl leading-relaxed text-neutral-400 md:self-start">
                    TAIL-PCR recovers the DNA flanking a known insertion
                    sequence, letting you identify where a T-DNA landed in the
                    genome.
                  </p>

                  <a
                    href="https://link.springer.com/protocol/10.1385/1-59259-413-1:241"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="
                          group mx-auto inline-flex w-fit max-w-sm items-center gap-3
                          rounded-2xl border border-white/10 bg-white/5
                          px-5 py-4
                          transition-all
                          hover:border-white/20 hover:bg-white/10
                          md:mx-0
                        "
                  >
                    <ExternalLink className="h-4 w-4 shrink-0 text-indigo-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />

                    <div className="text-left">
                      <p className="text-sm font-medium text-neutral-100">
                        TAIL-PCR Protocol And Overview
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-500">
                        Springer Methods in Molecular Biology
                      </p>
                    </div>
                  </a>
                </div>
              </div>
            </CarouselItem>

            <CarouselItem>
              <div className="flex min-h-[360px] flex-col justify-center space-y-8 px-4 text-center">
                <h2 className="text-3xl font-semibold tracking-tight text-chart-2">
                  The usual workflow is multi-step and manual
                </h2>

                <p className="mx-auto max-w-3xl text-xl leading-relaxed text-neutral-400">
                  Standard TAIL-PCR requires multiple rounds of nested
                  amplification before the correct product can be identified,
                  followed by gel-based validation and manual band extraction.
                </p>

                {/* Visual workflow */}
                <div className="mx-auto flex flex-wrap items-center justify-center gap-4 text-sm text-neutral-300">
                  <span className="rounded-full border border-green-500/30 bg-green-500/10 px-4 py-2 text-green-300">
                    PCR round 1
                  </span>
                  <span className="text-neutral-500">→</span>

                  <span className="rounded-full border border-lime-500/30 bg-lime-500/10 px-4 py-2 text-lime-300">
                    PCR round 2
                  </span>
                  <span className="text-neutral-500">→</span>

                  <span className="rounded-full border border-yellow-500/30 bg-yellow-500/10 px-4 py-2 text-yellow-300">
                    PCR round 3
                  </span>
                  <span className="text-neutral-500">→</span>

                  <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-amber-300">
                    Gel electrophoresis
                  </span>
                  <span className="text-neutral-500">→</span>

                  <span className="rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-orange-300">
                    Excise band
                  </span>
                  <span className="text-neutral-500">→</span>

                  <span className="rounded-full border border-red-500/30 bg-red-500/10 px-4 py-2 text-red-300">
                    Sequence
                  </span>
                </div>

                <p className="mx-auto max-w-2xl text-base leading-relaxed text-neutral-500">
                  Each step adds time, handling, and opportunities for error
                  before you even get to the insertion site.
                </p>
              </div>
            </CarouselItem>

            <CarouselItem>
              <div className="grid min-h-[360px] gap-8 px-4 md:grid-cols-[0.95fr_1.05fr] md:items-center">
                <div className="space-y-6 text-center md:text-left">
                  <h2 className="text-3xl font-semibold tracking-tight text-chart-2">
                    Nanopore removes the gel step
                  </h2>

                  <p className="text-xl leading-relaxed text-neutral-400">
                    Instead of running a tertiary PCR, visualising the band on
                    an agarose gel, and cutting it out by hand, we sequence the
                    earlier PCR product directly with nanopore.
                  </p>

                  <p className="text-xl leading-relaxed text-neutral-400">
                    That skips gel imaging, band excision, and purification,
                    while still getting you to the insertion site faster.
                  </p>
                </div>

                <FigureFrame
                  src="/agarose-gel.svg"
                  alt="Agarose gel schematic"
                />
              </div>
            </CarouselItem>

            <CarouselItem>
              <div className="flex min-h-[360px] flex-col items-center justify-center space-y-6 px-4 text-center">
                <h2 className="text-3xl font-semibold tracking-tight text-chart-2">
                  How InsertScout helps
                </h2>

                <p className="max-w-2xl text-xl leading-relaxed text-neutral-400">
                  InsertScout helps you organise projects, add references, and
                  interpret nanopore reads so you can review insertion evidence
                  with less manual work.
                </p>
              </div>
            </CarouselItem>

            <CarouselItem>
              <div className="flex min-h-[320px] flex-col items-center justify-center text-center space-y-6 px-4">
                <h2 className="text-3xl font-semibold tracking-tight text-chart-2">
                  Step 1: Create a project
                </h2>

                <p className="max-w-2xl text-xl leading-relaxed text-neutral-400">
                  Projects keep your sequencing data, references, and results
                  organised in one place.
                </p>
              </div>
            </CarouselItem>

            <CarouselItem>
              <div className="flex min-h-[320px] flex-col items-center justify-center text-center space-y-6 px-4">
                <h2 className="text-3xl font-semibold tracking-tight text-chart-2">
                  Step 2: Add your references
                </h2>

                <p className="max-w-2xl text-xl leading-relaxed text-neutral-400">
                  Before analysis can begin, you will need to check our existing
                  database for appropriate genomes. If none are available, you
                  can add your own from the left-hand sidebar under “Genomes”
                  and “Annotations”.
                </p>

                <div
                  className="
                    w-full max-w-2xl rounded-2xl
                    border border-amber-400/20
                    bg-amber-400/10
                    px-5 py-4 text-left
                  "
                >
                  <p className="text-base font-semibold text-amber-300">
                    Recommended: add Ti plasmid references
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-amber-100/80">
                    Ti plasmids are optional, but providing them improves the
                    JBrowse experience in the Visualise tab, strengthens
                    inference about inserted genetic content, and helps call
                    insertion sites with greater confidence.
                  </p>
                </div>
              </div>
            </CarouselItem>

            <CarouselItem>
              <div className="flex min-h-[320px] flex-col items-center justify-center text-center space-y-6 px-4">
                <h2 className="text-3xl font-semibold tracking-tight text-chart-2">
                  Step 3: Upload reads and start analysis
                </h2>

                <p className="max-w-2xl text-xl leading-relaxed text-neutral-400">
                  Once your project and references are ready, upload your
                  nanopore reads, run the analysis, and review candidate
                  insertion sites in the app.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-neutral-300">
                  <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-indigo-300">
                    Upload reads
                  </span>
                  <span className="text-neutral-500">→</span>

                  <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-blue-300">
                    Run analysis
                  </span>
                  <span className="text-neutral-500">→</span>

                  <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-cyan-300">
                    Review insertion sites
                  </span>
                </div>
              </div>
            </CarouselItem>

            <CarouselItem>
              <div className="flex min-h-[320px] flex-col items-center justify-center text-center space-y-6 px-4">
                <h2 className="text-3xl font-semibold tracking-tight text-chart-2">
                  You are ready to begin
                </h2>

                <p className="max-w-2xl text-xl leading-relaxed text-neutral-400">
                  Your project is set up. Your references are in place.
                  <br />
                  Time to find your insertion sites.
                </p>

                <div className="pt-4">
                  <Button
                    onClick={handleEnterInsertScout}
                    disabled={isCompleting}
                    className="bg-indigo-600 text-white hover:bg-indigo-500"
                  >
                    {isCompleting
                      ? "Saving..."
                      : reviewMode
                        ? "Back to InsertScout"
                        : "Enter InsertScout"}
                  </Button>
                </div>
              </div>
            </CarouselItem>
          </CarouselContent>

          <div className="mt-8 flex items-center justify-center gap-3">
            <CarouselPrevious className="static translate-y-0" />
            <CarouselNext className="static translate-y-0" />
          </div>
        </Carousel>
        {activeIndex >= SLIDES.tailPcrIntro &&
          activeIndex < SLIDES.webpageIntro && (
            <div className="mb-6 flex justify-end">
              <button
                type="button"
                onClick={() => api?.scrollTo(SLIDES.webpageIntro)}
                className="text-sm text-neutral-400 underline underline-offset-4 hover:text-neutral-200"
              >
                Already familiar? Skip to our quick webpage introduction.
              </button>
            </div>
          )}
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={null}>
      <OnboardingSlides />
    </Suspense>
  );
}
