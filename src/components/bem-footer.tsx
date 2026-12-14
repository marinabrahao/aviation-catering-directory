import { ArrowUpRight } from "lucide-react";
import { FooterLegal } from "@/components/footer-legal";

export function BemFooter() {
  return (
    <footer className="relative mt-auto border-t border-line bg-white/60">
      <div className="h-1 w-full bg-bem-warm" />
      <div className="mx-auto flex w-full max-w-[1568px] flex-col gap-8 px-5 py-10 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-[68px]">
        <div className="max-w-xl">
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-bronze">
              Bem Cabin Systems
            </span>
            <span className="h-px w-10 bg-bronze/40" />
          </div>
          <p className="mt-3 font-serif text-[24px] leading-snug text-ink">
            Juntos somos bem melhores.
          </p>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Together we are much better — connecting aviation, crew, and
            aircraft owners.
          </p>
        </div>

        <div className="text-xs leading-relaxed text-muted/80 lg:text-right">
          <p>Cabin operations · Crew coordination · Supplier directory</p>
          <a
            href="https://soubem.com.br"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 font-medium text-bronze transition hover:text-ink"
          >
            soubem.com.br
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <p className="mt-3 max-w-xs lg:ml-auto">
            Crew-sourced contacts · Always confirm details directly with the
            supplier.
          </p>
        </div>
      </div>

      <div className="border-t border-line/70">
        <div className="mx-auto flex w-full max-w-[1568px] flex-col gap-2 px-5 py-4 text-xs text-muted/70 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-[68px]">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em]">
            Created by Auta Cabin Systems
          </span>
          <FooterLegal />
        </div>
      </div>
    </footer>
  );
}
