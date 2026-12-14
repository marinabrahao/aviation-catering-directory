type BemHeaderProps = {
  title: string;
};

export function BemHeader({ title }: BemHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#EAE5DC] bg-[#FAF8F5]">
      <div className="mx-auto grid h-[86px] w-full max-w-[1568px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:h-[94px] sm:gap-4 sm:px-8 lg:px-[68px]">
        <div className="min-w-0" />

        <div className="flex min-w-0 flex-col items-center text-center">
          <h1 className="mt-1 min-w-0 truncate font-serif text-2xl font-normal tracking-tight text-[#1C1917] sm:text-3xl">
            {title}
          </h1>
          <span
            aria-hidden="true"
            className="mt-2 h-px w-10 bg-[#D8C9B8]"
          />
        </div>

        <div className="flex min-w-0 justify-end">
          <img src="/bem-logo-solutions.svg" alt="Bem Cabin Solutions" className="h-9 w-auto" />
        </div>
      </div>
    </header>
  );
}