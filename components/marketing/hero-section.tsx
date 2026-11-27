import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { HeroInteractiveCanvas } from "@/components/marketing/hero-interactive-canvas";

export function HeroSection() {
  return (
    <section className="landing-reveal relative mx-auto max-w-7xl px-5 pt-8 pb-10 sm:px-6 lg:px-10 lg:pt-12 lg:pb-16 overflow-hidden">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
        <div className="landing-hero-item min-w-0 lg:col-span-6">

          <h1 className="text-4xl sm:text-6xl lg:text-8xl font-bold tracking-[-0.04em] leading-[0.98] text-foreground uppercase">
            Build forms people <br />
            <span className="text-muted-foreground">actually finish.</span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-7 text-foreground/75 font-normal sm:text-lg sm:leading-8">
            A focused workspace for building clear, thoughtful forms.
            Arrange questions on an open canvas, preview every detail, and share a link without friction.
          </p>



        </div>

        {/* Interactive animated drag-and-drop showcase */}
        <div className="landing-hero-item min-w-0 lg:col-span-6 relative">
          <HeroInteractiveCanvas />
        </div>
      </div>
    </section>
  );
}
