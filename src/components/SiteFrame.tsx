import Image from "next/image";
import type { ReactNode } from "react";

export const CAMP_NAME = "MAD CAMP · KAIST 몰입캠프";

export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <header className="site-header">
        <div className="site-width flex min-h-[60px] items-center gap-3 md:min-h-[75px] md:gap-[54px]">
          <div className="flex flex-none items-center gap-3">
            <Image
              src="/goosenet-symbol.png"
              alt=""
              width={40}
              height={40}
              unoptimized
              className="size-9 flex-none rounded-[13px] md:size-10"
            />
            <span className="whitespace-nowrap text-[22px] font-black">거위넷</span>
          </div>
          <span className="text-xs font-bold text-muted">{CAMP_NAME}</span>
        </div>
      </header>
      {children}
    </div>
  );
}
