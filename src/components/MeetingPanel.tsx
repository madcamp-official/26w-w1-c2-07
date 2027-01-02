import type { Settlement } from "@/lib/types";

export function MeetingPanel({ me, settlements, settlementError, confirming, onConfirm }: {
  me: string | null;
  settlements: Settlement[] | undefined;
  settlementError: string;
  confirming: boolean;
  onConfirm: () => void;
}) {
  const unpaid = settlements?.some((settlement) => !settlement.done);

  return (
    <section className="grid gap-3">
      <h3 className="text-lg font-black">실제로 만났나요?</h3>
      <div className="text-sm text-muted">
        <p>만남 완료를 확인하면 내 계정만 그룹에서 나가요.</p>
        <p>나간 뒤에는 이 채팅방에 다시 들어올 수 없어요.</p>
      </div>
      {unpaid && (
        <div className="rounded-xl bg-amber-100 p-3 text-sm text-amber-950">
          <p className="font-bold">아직 완료되지 않은 정산이 있어요.</p>
          <p className="mt-1">그룹에서 나가면 정산 내역을 다시 볼 수 없어요.</p>
        </div>
      )}
      {settlementError && !unpaid && (
        <p className="rounded-xl bg-amber-100 p-3 text-sm text-amber-950">정산 상태를 확인하지 못했어요. 그룹에서 나가면 정산 내역을 볼 수 없어요.</p>
      )}
      <button
        type="button"
        className={`action w-full ${unpaid ? "bg-[#ab2e38]" : ""}`}
        disabled={confirming || !me || (settlements === undefined && !settlementError)}
        onClick={onConfirm}
      >
        {confirming ? "확인 중…" : "만남 완료 확인"}
      </button>
    </section>
  );
}
