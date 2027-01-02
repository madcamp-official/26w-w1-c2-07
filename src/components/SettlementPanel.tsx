"use client";

import { useId, useState, type FormEvent } from "react";
import { confirmPayment, createSettlement } from "@/lib/api";
import { errorText } from "@/lib/errors";
import type { Room, Settlement } from "@/lib/types";

const numberFormat = new Intl.NumberFormat("ko-KR");
export const won = (amount: number) => `${numberFormat.format(amount)}원`;

type Props = {
  room: Room;
  me: string | null;
  settlements: Settlement[] | undefined;
  loadError: string;
  refresh: () => Promise<void>;
};

export function SettlementPanel({ room, me, settlements, loadError, refresh }: Props) {
  const titleId = useId();
  const titleErrorId = `${titleId}-error`;
  const [amount, setAmount] = useState("");
  const [titleMissing, setTitleMissing] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [startAfter, setStartAfter] = useState<number>();
  const current = settlements?.[0];
  const members = room.members.length;
  const myName = room.members.find((member) => member.id === me)?.name;
  const showCreate = settlements !== undefined && (!current || (current.done && current.id === startAfter));
  const validAmount = Number.isInteger(Number(amount)) && Number(amount) >= members && Number(amount) <= 10_000_000 && members > 0;
  const preview = validAmount ? Math.floor(Number(amount) / members) : 0;

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
      await refresh();
    } catch (failure) {
      setError(errorText(failure));
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = String(new FormData(event.currentTarget).get("title") ?? "").trim();
    if (!title) {
      setTitleMissing(true);
      event.currentTarget.querySelector<HTMLInputElement>('input[name="title"]')?.focus();
      return;
    }
    if (!validAmount) {
      setError("결제 총액을 확인해 주세요.");
      return;
    }
    void run(async () => {
      await createSettlement(room.id, title, Number(amount));
      setAmount("");
    });
  }

  const paidCount = current?.shares.filter((share) => share.paid).length ?? 0;
  const payer = room.members.find((member) => member.id === current?.payer_id);
  const isPayer = Boolean(me && current?.payer_id === me);

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-black">{current && !showCreate ? current.title : "N분의 1 정산"}</h3>
        {current && !showCreate && (
          <span className={`tag ${current.done ? "bg-lime-100 text-lime-900" : ""}`}>
            {current.done ? "정산 완료" : `입금 ${paidCount}/${current.shares.length}명`}
          </span>
        )}
      </div>
      {settlements === undefined && !loadError && <p role="status" className="text-sm text-muted">정산을 불러오는 중이에요.</p>}
      {loadError && (
        <div className="grid gap-2">
          <p role="alert" className="text-sm text-red-700">{loadError}</p>
          <button type="button" className="action-outline" onClick={refresh}>다시 불러오기</button>
        </div>
      )}
      {showCreate && (
        <form method="post" onSubmit={handleSubmit} className="grid gap-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="field font-bold">
              <label htmlFor={titleId}>정산 제목 <span aria-hidden="true" className="text-red-700">*</span></label>
              <input
                id={titleId}
                name="title"
                className="control"
                required
                maxLength={30}
                placeholder="예: 저녁 식사"
                aria-invalid={titleMissing || undefined}
                aria-describedby={titleMissing ? titleErrorId : undefined}
                onInvalid={(event) => {
                  event.preventDefault();
                  setTitleMissing(true);
                  event.currentTarget.focus();
                }}
                onChange={(event) => {
                  if (event.currentTarget.value.trim()) setTitleMissing(false);
                }}
              />
              {titleMissing && <p id={titleErrorId} role="alert" className="text-xs text-red-700">정산 제목을 입력해 주세요.</p>}
            </div>
            <label className="field font-bold">
              결제 총액
              <input name="amount" className="control" type="number" inputMode="numeric" min={members} max={10_000_000} step={1} required value={amount} onChange={(event) => setAmount(event.target.value)} />
            </label>
          </div>
          <div className="flex flex-wrap justify-between gap-1 text-xs text-muted">
            <p>결제자 · 요청자 <strong className="text-ink">{myName ? `${myName} (나)` : "—"}</strong></p>
            <p>참여 인원 <strong className="text-ink">{members}명</strong></p>
          </div>
          <Amounts share={preview} recipients={members - 1} />
          <p className="text-xs text-muted">확정하면 공지사항에서 정산 내역을 볼 수 있어요.</p>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button type="submit" className="action" disabled={busy || !validAmount || !me || Boolean(loadError)}>
            {busy ? "요청하는 중…" : "정산 확정"}
          </button>
        </form>
      )}
      {current && !showCreate && (
        <>
          <p className="text-sm text-muted">결제 총액 · 참여 인원 <strong className="text-ink">{won(current.total)} · {current.member_count}명</strong></p>
          <Amounts share={current.per_person} recipients={current.member_count - 1} />
          <p className="text-xs text-muted">결제자 {payer?.name ?? "그룹원"}만 입금을 확인할 수 있어요.</p>
          <ul className="grid gap-2">
            {current.shares.map((share) => {
              const name = room.members.find((member) => member.id === share.user_id)?.name ?? "그룹원";
              return (
                <li className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold" key={share.user_id}>
                  <span>{name}{share.user_id === me ? " (나)" : ""}</span>
                  <span className={`tag ${share.paid ? "bg-lime-100 text-lime-900" : "bg-amber-100 text-amber-900"}`}>{share.paid ? "입금 완료" : "입금 미완료"}</span>
                  {!share.paid && isPayer && (
                    <button type="button" className="action w-full" disabled={busy} onClick={() => run(() => confirmPayment(current.id, share.user_id))}>
                      {name} 입금 확인
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {current.done && <button type="button" className="action-outline" onClick={() => { setStartAfter(current.id); setError(""); setTitleMissing(false); }}>새 정산 만들기</button>}
        </>
      )}
    </section>
  );
}

function Amounts({ share, recipients }: { share: number; recipients: number }) {
  return (
    <dl className="grid gap-1 rounded-xl bg-brand-soft px-3 py-2 text-sm text-muted">
      <div className="flex justify-between gap-2">
        <dt>1인 부담액</dt><dd className="font-black text-ink">{share ? won(share) : "—"}</dd>
      </div>
      <div className="flex justify-between gap-2">
        <dt>결제자 수령 대상</dt><dd className="font-black text-ink">{share ? won(share * recipients) : "—"}</dd>
      </div>
    </dl>
  );
}
