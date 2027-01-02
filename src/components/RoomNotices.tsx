import type { Appointment, Settlement } from "@/lib/types";
import { formatAppointmentTime } from "./AppointmentPanel";
import { won } from "./SettlementPanel";

export type NoticeKey = "appointment" | number;

type Props = {
  appointment: Appointment | null | undefined;
  settlements: Settlement[] | undefined;
  error: string;
  expanded?: NoticeKey;
  onOpen?: (key: NoticeKey) => void;
};

export function RoomNotices({ appointment, settlements, error, expanded, onOpen }: Props) {
  const confirmed = appointment?.state === "confirmed" ? appointment : null;
  const visibleSettlements = onOpen ? settlements?.slice(0, 1) : settlements;
  const empty = appointment !== undefined && settlements !== undefined && !confirmed && !settlements.length;

  return (
    <section className="grid gap-2">
      <h3 className="text-lg font-black">{onOpen ? "현재 공지" : "공지사항"}</h3>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {empty && !error && <p className="text-sm text-muted">공지가 아직 없어요</p>}
      {!error && !confirmed && !visibleSettlements?.length && !empty && (
        <p role="status" className="text-sm text-muted">공지를 불러오는 중이에요.</p>
      )}
      {confirmed && (
        <NoticeCard title="약속" id="appointment" expanded={expanded} onOpen={onOpen} highlight
          summary={`${formatAppointmentTime.format(new Date(confirmed.meet_at))} · ${confirmed.place}`}
        >
          <dl className="grid gap-1">
            <div><dt className="inline font-bold">일시 </dt><dd className="inline">{formatAppointmentTime.format(new Date(confirmed.meet_at))}</dd></div>
            <div><dt className="inline font-bold">장소 </dt><dd className="inline">{confirmed.place}</dd></div>
          </dl>
          {confirmed.memo && <p className="mt-2 whitespace-pre-wrap">{confirmed.memo}</p>}
        </NoticeCard>
      )}
      {visibleSettlements?.map((settlement) => (
        <NoticeCard key={settlement.id} title={onOpen ? "정산" : `정산 · ${settlement.title}`} id={settlement.id} expanded={expanded} onOpen={onOpen}
          summary={`1인 부담액 ${won(settlement.per_person)}`}
        >
          <dl className="grid gap-1">
            <div><dt className="inline font-bold">결제 총액 </dt><dd className="inline">{won(settlement.total)}</dd></div>
            <div><dt className="inline font-bold">참여 인원 </dt><dd className="inline">{settlement.member_count}명</dd></div>
            <div><dt className="inline font-bold">입금 상태 </dt><dd className="inline">{settlement.done ? "정산 완료" : "입금 확인 중"}</dd></div>
          </dl>
        </NoticeCard>
      ))}
    </section>
  );
}

function NoticeCard({ id, title, summary, highlight, expanded, onOpen, children }: {
  id: NoticeKey;
  title: string;
  summary: string;
  highlight?: boolean;
  expanded?: NoticeKey;
  onOpen?: (key: NoticeKey) => void;
  children: React.ReactNode;
}) {
  const style = `rounded-2xl px-4 py-3 text-left text-sm ${highlight ? "bg-brand-soft" : "bg-surface"}`;
  const heading = <><strong className="block">{title}</strong><span className="block text-xs text-muted">{summary}</span></>;

  return onOpen ? (
    <button type="button" className={`${style} w-full focus-visible:outline-brand`} onClick={() => onOpen(id)}>{heading}</button>
  ) : (
    <details open={expanded === id || undefined} className={style}>
      <summary className="cursor-pointer list-none focus-visible:outline-brand">{heading}</summary>
      <div className="mt-2 border-t border-line pt-2 text-xs text-muted">{children}</div>
    </details>
  );
}
