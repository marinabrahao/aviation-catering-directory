import { FooterLegal } from "@/components/footer-legal";

export function BemFooter() {
  return (
    <footer className="relative mt-auto border-t border-line bg-white/60">
      <div className="h-1 w-full bg-bem-warm" />
      <div className="border-t border-line/70">
        <div className="mx-auto flex w-full max-w-[1568px] flex-col gap-2 px-5 py-4 text-xs text-muted/70 sm:flex-row sm:items-center sm:justify-end sm:px-8 lg:px-[68px]">
          <FooterLegal />
        </div>
      </div>
    </footer>
  );
}
