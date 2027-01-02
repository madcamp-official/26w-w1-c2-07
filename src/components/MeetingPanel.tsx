import type { Member, Settlement } from "@/lib/types";

const REQUIRED_CONFIRMATIONS = 2;

export function MeetingPanel({ members, me, settlements, settlementError, confirming, onConfirm, onBack }: {
  members: Member[];
  me: string | null;
  settlements: Settlement[] | undefined;
  settlementError: string;
  confirming: boolean;
  onConfirm: () => void;
  onBack: () => void;
}) {
  const count = members.filter((member) => member.met).length;
  const hasConfirmed = members.some((member) => member.id === me && member.met);
  const unpaid = settlements?.some((settlement) => !settlement.done);

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-black">{hasConfirmed ? "한 명 더 확인하면 완료돼요" : "실제로 만났나요?"}</h3>
        <p className="tag" aria-live="polite">확인 {count}/{REQUIRED_CONFIRMATIONS}명</p>
      </div>
      <div className="text-sm text-muted">
        <p>{hasConfirmed ? "내 확인을 받았어요." : "만남을 마쳤다면 확인해 주세요."}</p>
        <p>{hasConfirmed ? "다른 그룹원 한 명이 더 확인하면 모임이 종료돼요." : "서로 다른 그룹원 2명이 확인하면 모임이 종료돼요."}</p>
      </div>
      {unpaid && (
        <div className="rounded-xl bg-amber-100 p-3 text-sm text-amber-950">
          <p className="font-bold">아직 완료되지 않은 정산이 있어요.</p>
          <p className="mt-1">그룹 해제 후 채팅방과 정산 내역을 다시 볼 수 없어요.</p>
        </div>
      )}
      {settlementError && !unpaid && (
        <p className="rounded-xl bg-amber-100 p-3 text-sm text-amber-950">정산 상태를 확인하지 못했어요. 그룹 해제 후에는 정산 내역을 볼 수 없어요.</p>
      )}
      <button
        type="button"
        className={`action w-full ${unpaid ? "bg-[#ab2e38]" : ""}`}
        disabled={hasConfirmed || confirming || !me || (settlements === undefined && !settlementError)}
        onClick={onConfirm}
      >
        {hasConfirmed ? "만남 확인 완료" : confirming ? "확인 중…" : "만남 완료 확인"}
      </button>
      {hasConfirmed && <button type="button" className="action-outline" onClick={onBack}>채팅으로 돌아가기</button>}
    </section>
  );
}
