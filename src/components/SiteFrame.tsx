import type { ReactNode } from "react";

export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <div className="site [--site-header-height:61px] md:[--site-header-height:76px]">
      <header className="site-header grid min-h-[var(--site-header-height)] shrink-0 items-center">
        <div className="site-width flex items-center gap-3 md:gap-[54px]">
          <div className="flex flex-none items-center gap-3">
            <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-[13px] bg-brand text-xl font-black text-white md:size-10 md:text-[23px]">거</span>
            <span className="whitespace-nowrap text-[22px] font-black">거위넷</span>
          </div>
          <span className="text-xs font-bold text-muted">MAD CAMP · KAIST 몰입캠프</span>
        </div>
      </header>
      {children}
    </div>
  );
}
