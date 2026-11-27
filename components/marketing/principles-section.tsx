const PRINCIPLES = [
  {
    index: "01",
    title: "Drag, drop, done",
    tag: "Builder · No code",
    description:
      "Add questions, reorder them, and adjust options right on the canvas. No nested menus, no settings maze.",
  },
  {
    index: "02",
    title: "See exactly what they see",
    tag: "Preview · Live",
    description:
      "Switch to the respondent view at any moment and test every question before you share the form.",
  },
  {
    index: "03",
    title: "Share in one click",
    tag: "Publish · One link",
    description:
      "Publish a clean, responsive form link and drop it into an email, a chat, or your site.",
  },
] as const;

export function PrinciplesSection() {
  return (
    <section
      id="why"
      className="landing-reveal relative border-t border-foreground/18 py-20 lg:py-24 overflow-hidden"
    >
      <div className="w-full pl-5 pr-0 sm:pl-6 lg:pl-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))]">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Column: Editorial Header */}
          <div className="pr-5 sm:pr-6 lg:pr-0 lg:col-span-4 lg:sticky lg:top-24 lg:self-start">
            <div className="mb-4 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-primary" />
              <span>Why Formora</span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.04em] leading-[1.05] text-foreground">
              Form creation, without the clutter.
            </h2>

            <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
              Every detail in Formora is built to help you craft forms that
              respondents actually finish.
            </p>

            <div className="mt-8 hidden lg:flex items-center gap-3 border-t border-border/60 pt-4 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              <span className="text-foreground font-semibold">03 Reasons</span>
              <span className="text-border">/</span>
              <span>Less friction, more responses</span>
            </div>
          </div>

          {/* Right Column: Flush-Right, Left-Rounded Interactive Rows */}
          <div className="lg:col-span-8 space-y-3">
            {PRINCIPLES.map((item) => (
              <div
                key={item.index}
                className="group grid grid-cols-1 gap-4 rounded-l-2xl rounded-r-none border border-r-0 border-border/60 bg-muted/80 py-7 pl-6 pr-6 transition-colors duration-200 hover:border-primary hover:bg-primary sm:grid-cols-12 sm:items-start sm:gap-6 sm:py-8 sm:pl-8 sm:pr-10 lg:pr-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))]"
              >
                <div className="flex items-center justify-between gap-3 sm:col-span-2 sm:block">
                  <span className="font-mono text-2xl font-semibold tracking-tight text-muted-foreground/60 transition-colors duration-200 group-hover:text-primary-foreground/80">
                    {item.index}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground transition-colors duration-200 group-hover:text-primary-foreground/85 sm:hidden">
                    {item.tag}
                  </span>
                </div>

                <div className="min-w-0 sm:col-span-10 space-y-2.5">
                  <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-2">
                    <h3 className="text-lg font-semibold tracking-[-0.03em] text-foreground transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-primary-foreground">
                      {item.title}
                    </h3>
                    <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground transition-colors duration-200 group-hover:text-primary-foreground/85">
                      {item.tag}
                    </span>
                  </div>

                  <p className="max-w-xl text-sm text-muted-foreground leading-relaxed transition-colors duration-200 group-hover:text-primary-foreground/90">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
