"use client";

import { useState, type FormEvent } from "react";
import { agreeAppointment, proposeAppointment } from "@/lib/api";
import { errorText } from "@/lib/errors";
import type { Appointment, Room } from "@/lib/types";
import { useFormValidation } from "./useFormValidation";

export const formatAppointmentTime = new Intl.DateTimeFormat("ko-KR", {
  month: "long", day: "numeric", weekday: "long", hour: "numeric", minute: "2-digit", timeZone: "Asia/Seoul",
});

type Props = {
  room: Room;
  me: string | null;
  appointment: Appointment | null | undefined;
  loadError: string;
  refresh: () => Promise<void>;
  onNotice: () => void;
};

export function AppointmentPanel({ room, me, appointment, loadError, refresh, onNotice }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const validation = useFormValidation({
    date: { missing: "날짜를 선택해 주세요.", invalid: "유효한 날짜를 입력해 주세요." },
    time: { missing: "시간을 선택해 주세요.", invalid: "유효한 시간을 입력해 주세요." },
    place: { missing: "장소를 입력해 주세요.", invalid: "장소를 입력해 주세요." },
  });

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
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();
    const input = { date: value("date"), time: value("time"), place: value("place"), memo: value("memo") };
    if (!input.place) {
      validation.showError(event.currentTarget, "place", "장소를 입력해 주세요.");
      return;
    }
    void run(() => proposeAppointment(room.id, input));
  }

  const showForm = appointment === null || appointment?.state === "expired";
  const confirmed = appointment?.state === "confirmed";
  const hasAgreed = Boolean(me && appointment?.agreed.includes(me));

  return (
    <section className="grid gap-3">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-black">{appointment && !showForm ? `${appointment.place}에서 만나요` : "약속 제안"}</h3>
          {appointment && !showForm && (
            <span className={`tag ${confirmed ? "bg-lime-100 text-lime-900" : ""}`}>
              {confirmed ? "약속 확정" : `동의 ${appointment.agreed.length}/${room.members.length}명`}
            </span>
          )}
        </div>
        {showForm && <p className="mt-1 text-sm text-muted">모든 그룹원이 동의하면 약속이 확정돼요. 시간은 한국 시각이에요.</p>}
        {appointment?.state === "expired" && <p className="mt-2 text-sm text-muted">이전 제안의 약속 시각이 지났어요.</p>}
      </div>
      {appointment === undefined && !loadError && <p role="status" className="text-sm text-muted">약속을 불러오는 중이에요.</p>}
      {loadError && (
        <div className="grid gap-2">
          <p role="alert" className="text-sm text-red-700">{loadError}</p>
          <button type="button" className="action-outline" onClick={refresh}>다시 불러오기</button>
        </div>
      )}
      {showForm && (
        <form method="post" onSubmit={handleSubmit} {...validation.formProps} className="grid gap-2">
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="field font-bold">
              날짜
              <input className="control" name="date" type="date" required {...validation.fieldProps("date")} />
              {validation.error("date")}
            </label>
            <label className="field font-bold">
              시간
              <input className="control" name="time" type="time" required {...validation.fieldProps("time")} />
              {validation.error("time")}
            </label>
          </div>
          <label className="field font-bold">
            장소
            <input className="control" name="place" placeholder="만날 장소 · 최대 50자" required maxLength={50} pattern=".*\S.*" {...validation.fieldProps("place")} />
            {validation.error("place")}
          </label>
          <label className="field font-bold">
            메모 · 선택
            <textarea className="control resize-y" name="memo" placeholder="최대 200자" rows={2} maxLength={200} {...validation.fieldProps("memo")} />
            {validation.error("memo")}
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button type="submit" className="action" disabled={busy || Boolean(loadError)}>{busy ? "제안하는 중…" : "제안하기"}</button>
        </form>
      )}
      {appointment && !showForm && (
        <>
          <p className="text-sm text-muted">{formatAppointmentTime.format(new Date(appointment.meet_at))} · {appointment.place}</p>
          {appointment.memo && <p className="text-sm whitespace-pre-wrap text-muted">{appointment.memo}</p>}
          <ul className="grid gap-1 border-t border-line pt-2">
            {room.members.map((member) => {
              const agreed = appointment.agreed.includes(member.id);
              return (
                <li key={member.id} className="flex items-center justify-between gap-2 text-sm font-bold">
                  {member.name}{member.id === me ? " (나)" : ""}
                  <span className={`tag ${agreed ? "bg-lime-100 text-lime-900" : ""}`}>{agreed ? "동의 완료" : "동의 대기"}</span>
                </li>
              );
            })}
          </ul>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {confirmed ? (
            <button type="button" className="action" onClick={onNotice}>공지 보기</button>
          ) : (
            <button type="button" className="action" disabled={busy || hasAgreed || !me} onClick={() => run(() => agreeAppointment(appointment.id))}>
              {hasAgreed ? "다른 그룹원 동의 대기 중" : busy ? "동의하는 중…" : "약속에 동의하기"}
            </button>
          )}
        </>
      )}
    </section>
  );
}
