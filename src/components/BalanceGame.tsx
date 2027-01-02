"use client";

import { useEffect, useState } from "react";
import { getBalanceQuestion, voteBalance } from "@/lib/api";
import { errorText } from "@/lib/errors";
import type { BalanceQuestion, BalanceResult } from "@/lib/types";

const VOTE_MS = 5_000;
const RESULT_MS = 4_000;
type Choice = "A" | "B";

export function BalanceGame() {
  const [round, setRound] = useState<{ question: BalanceQuestion; deadline: number } | null>();
  const [previousId, setPreviousId] = useState<number>();
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getBalanceQuestion(previousId).then(
      (question) => {
        if (active) setRound(question ? { question, deadline: Date.now() + VOTE_MS } : null);
      },
      (failure) => { if (active) setError(errorText(failure)); },
    );
    return () => { active = false; };
  }, [previousId, attempt]);

  function next(id: number) {
    setRound(undefined);
    setPreviousId(id);
    setAttempt((value) => value + 1);
  }

  return (
    <section className="card min-h-[176px] bg-[#f0f5ff]" aria-label="밸런스 게임">
      {error ? (
        <div className="grid gap-2">
          <p role="alert" className="text-sm text-red-700">{error}</p>
          <button type="button" className="action-outline" onClick={() => { setError(""); setAttempt((value) => value + 1); }}>다시 시도</button>
        </div>
      ) : round ? (
        <BalanceRound key={round.deadline} {...round} onNext={() => next(round.question.id)} />
      ) : (
        <p role="status" className="py-8 text-center text-sm text-muted">
          {round === null ? "모든 질문에 답했어요." : "밸런스 게임을 불러오는 중이에요."}
        </p>
      )}
    </section>
  );
}

function BalanceRound({ question, deadline, onNext }: {
  question: BalanceQuestion;
  deadline: number;
  onNext: () => void;
}) {
  const [seconds, setSeconds] = useState(VOTE_MS / 1000);
  const [choice, setChoice] = useState<Choice>();
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<BalanceResult>();
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setInterval(() => setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 150);
    return () => clearInterval(timer);
  }, [deadline]);

  const finished = seconds === 0 && !saving;

  useEffect(() => {
    if (!finished) return;
    const timer = setTimeout(onNext, RESULT_MS);
    return () => clearTimeout(timer);
  }, [finished, onNext]);

  async function vote(nextChoice: Choice) {
    if (choice || saving || seconds === 0) return;
    setChoice(nextChoice);
    setSaving(true);
    setError("");
    try {
      setResult(await voteBalance(question.id, nextChoice));
    } catch (failure) {
      setChoice(undefined);
      setError(errorText(failure));
    } finally {
      setSaving(false);
    }
  }

  const total = result ? result.count_a + result.count_b : 0;
  const percentA = total && result ? Math.round(100 * result.count_a / total) : 0;
  const options = [["A", question.option_a], ["B", question.option_b]] as const;

  return (
    <div className="relative grid gap-3 text-center">
      {!finished && <span aria-label={`남은 시간 ${seconds}초`} className="absolute top-0 right-0 text-sm font-bold text-brand">{seconds}</span>}
      <h2 className="px-5 font-black">{question.question}</h2>
      {finished && result ? (
        <div className="grid gap-2" role="status">
          <div className="grid grid-cols-2 gap-1 text-xs font-bold">
            {options.map(([key, label]) => <p key={key}>{key} · {label}{result.my_choice === key ? " (내 선택)" : ""}</p>)}
          </div>
          <div aria-hidden="true" className="flex h-2 overflow-hidden rounded-full bg-brand-line">
            <div className="bg-brand" style={{ width: `${percentA}%` }} />
          </div>
          <p className="text-sm text-muted">A {percentA}% · {result.count_a}명 / B {100 - percentA}% · {result.count_b}명</p>
        </div>
      ) : finished ? (
        <p role="status" className="py-4 text-sm text-muted">{error || "투표 시간이 끝났어요. 다음 질문을 준비하고 있어요."}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {options.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className="action-outline min-h-[76px] aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:text-brand"
              onClick={() => vote(key)}
              disabled={Boolean(choice) || seconds === 0}
              aria-pressed={choice === key}
            >
              {key} · {label}
            </button>
          ))}
        </div>
      )}
      {!finished && error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
