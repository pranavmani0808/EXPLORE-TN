import { ChevronDown } from "lucide-react";
import { useT } from "@/hooks/use-lang";
import { FAQS } from "@/lib/faqs";

export function FaqSection() {
  const t = useT();
  return (
    <section aria-labelledby="faq-title" className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h2 id="faq-title" className="font-display text-h2 font-bold text-foreground">
        {t("Frequently asked questions")}
      </h2>
      <div className="mt-5 divide-y divide-border rounded-2xl border border-border bg-white">
        {FAQS.map((f) => (
          <details key={f.question} className="group px-5">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-base font-bold text-foreground [&::-webkit-details-marker]:hidden">
              {t(f.question)}
              <ChevronDown
                className="size-5 shrink-0 text-primary transition-transform group-open:rotate-180 motion-reduce:transition-none"
                aria-hidden
              />
            </summary>
            <p className="pb-5 text-base text-foreground/80">{t(f.answer)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
