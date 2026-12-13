import { ClerkProvider } from "@clerk/nextjs";

import { MarketingHeader } from "@/components/marketing/header";
import { HeroSection } from "@/components/marketing/hero-section";
import { WorkbenchSection } from "@/components/marketing/workbench-section";
import { PrinciplesSection } from "@/components/marketing/principles-section";
import { MarketingFooter } from "@/components/marketing/footer";

export default function Home() {
  return (
    <ClerkProvider>
      <main data-landing className="relative isolate min-h-screen overflow-x-clip bg-background font-sans text-foreground">
        <MarketingHeader />
        <HeroSection />
        <WorkbenchSection />
        <PrinciplesSection />
        <MarketingFooter />
      </main>
    </ClerkProvider>
  );
}
