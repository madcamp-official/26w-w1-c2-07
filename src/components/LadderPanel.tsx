"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { startLadder } from "@/lib/api";
import { errorText } from "@/lib/errors";
import { LADDER_HEIGHT, ladderCaught, ladderSteps, ladderTrail, rungY } from "@/lib/ladder";
import type { LadderGame, Member } from "@/lib/types";

const STEP_MS = 700; // 가로줄 하나를 지나는 시간
const COLUMN = 82; // 세로줄 사이의 간격(px)
const columnX = (column: number) => (column + 0.5) * COLUMN;

const PRIMARY = "h-11 flex-1 rounded-xl bg-brand text-[15px] font-bold text-white disabled:opacity-50";
const SECONDARY = "h-11 flex-1 rounded-xl border border-line bg-white text-[15px] font-bold text-brand";
const ITEM = "h-[34px] w-full rounded-[10px] border text-center text-xs";

type Props = {
  roomId: string;
  members: Member[];
  myId: string | null;
  closed: boolean;
  game: LadderGame | null;
  playId: number | null; // 이 게임이면 내려가는 모습부터, 아니면 결과를 바로 보여준다
  onStarted: () => Promise<void>;
  onClose: () => void;
};

export function LadderPanel({ roomId, members, myId, closed, game, playId, onStarted, onClose }: Props) {
  const panelRef = useRef<HTMLElement>(null);
  const [items, setItems] = useState<string[]>([]);
  const [againId, setAgainId] = useState<number | null>(null); // "다시 하기"를 누른 게임. 새 게임이 오면 저절로 풀린다
  const names = new Map(members.map((member) => [member.id, member.name]));

  // 좁은 화면에서는 창이 채팅을 덮으므로 입력하던 키보드를 내린다. 넓은 화면에서는 쓰던 메시지를 이어 쓸 수 있다.
  useEffect(() => {
    if (!matchMedia("(min-width: 64rem)").matches) panelRef.current?.focus();
  }, [playId]);

  return (
    <aside
      ref={panelRef}
      tabIndex={-1}
      aria-labelledby="ladder-title"
      className="fixed inset-0 z-10 overflow-y-auto bg-white p-6 text-ink outline-none lg:static lg:w-[400px] lg:shrink-0 lg:border-l lg:border-line"
    >
      <div className="mx-auto max-w-[352px]">
        <button
          type="button"
          className="mb-4 h-9 rounded-xl border border-line px-8 text-[13px] font-bold text-brand"
          onClick={onClose}
        >
          ← 그룹 채팅
        </button>
        <h2 id="ladder-title" className="text-xl font-black">
          사다리 타기
        </h2>
        {game && againId !== game.id ? (
          <Play
            key={game.id}
            game={game}
            names={names}
            myId={myId}
            animate={game.id === playId}
            onAgain={closed ? undefined : () => setAgainId(game.id)}
            onClose={onClose}
          />
        ) : (
          <Setup
            names={members.map((member) => member.name)}
            items={members.map((_, i) => items[i] ?? "")}
            onChange={setItems}
            onStart={async (filled) => {
              await startLadder(roomId, filled, game?.id ?? null);
              await onStarted();
            }}
          />
        )}
      </div>
    </aside>
  );
}

type SetupProps = {
  names: string[];
  items: string[];
  onChange: (items: string[]) => void;
  onStart: (items: string[]) => Promise<void>;
};

function Setup({ names, items, onChange, onStart }: SetupProps) {
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setStarting(true);
    setError("");
    try {
      await onStart(items);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setStarting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <p className="mt-1.5 text-[15px] text-muted">걸릴 항목을 적어 주세요. 빈칸은 통과예요.</p>
      <Board
        names={names}
        items={items.map((item, i) => (
          <input
            key={i}
            aria-label={`${i + 1}번째 칸의 항목`}
            placeholder="직접 입력"
            maxLength={10}
            value={item}
            readOnly={starting}
            onChange={(event) => onChange(items.map((old, j) => (j === i ? event.target.value : old)))}
            // iPhone은 16px보다 작은 입력칸을 누르면 화면을 확대하므로 좁은 화면에서는 글자를 키운다.
            className={`${ITEM} bg-white px-1 text-base font-bold placeholder:text-xs placeholder:font-normal placeholder:text-muted lg:text-xs ${
              item.trim() ? "border-brand" : "border-line"
            }`}
          />
        ))}
      >
        <Lines count={names.length} className="stroke-brand" />
        <foreignObject x={0} y={34} width={names.length * COLUMN} height={28}>
          <p className="mx-auto w-[200px] max-w-full rounded-full bg-white text-center text-xs leading-7 font-bold text-brand">
            시작하면 가로줄이 생겨요
          </p>
        </foreignObject>
      </Board>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="mt-2 flex">
        <button type="submit" className={PRIMARY} disabled={starting || items.every((item) => !item.trim())}>
          시작하기
        </button>
      </div>
    </form>
  );
}

type PlayProps = {
  game: LadderGame;
  names: Map<string, string>;
  myId: string | null;
  animate: boolean;
  onAgain?: () => void;
  onClose: () => void;
};

function Play({ game, names, myId, animate, onAgain, onClose }: PlayProps) {
  const end = ladderSteps(game.rungs);
  const [time, setTime] = useState(() =>
    animate && !matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : end,
  );
  const done = time >= end;

  useEffect(() => {
    if (done) return;
    let last: number | undefined;
    let frame = requestAnimationFrame(function tick(now) {
      // 다른 탭을 보는 동안은 멈추고, 돌아오면 이어서 내려간다.
      const passed = Math.min(now - (last ?? now), 50);
      last = now;
      setTime((current) => current + passed / STEP_MS);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [done]);

  const nameOf = (id: string) => names.get(id) ?? "그룹원"; // 계정을 삭제한 사람
  const caught = ladderCaught(game);
  const caughtColumns = new Set(caught.map(({ column }) => column));
  const caughtEnds = new Set(caught.map(({ end }) => end));
  const trails = game.players.map((_, column) => ladderTrail(game.rungs, column, time));
  const highlighted = done ? [...caughtColumns] : game.players.flatMap((id, column) => (id === myId ? [column] : []));

  return (
    <>
      <div role="status" className={`mt-1.5 text-[15px] ${done ? "font-bold text-brand" : "text-muted"}`}>
        {done
          ? caught.map(({ playerId, item }) => (
              <p key={playerId}>
                {nameOf(playerId)}님이 걸렸어요! {item}
              </p>
            ))
          : "사다리를 타고 내려가는 중이에요..."}
      </div>
      <Board
        names={game.players.map(nameOf)}
        highlightedNames={done ? caughtColumns : undefined}
        items={game.missions.map((item, i) => (
          <p
            key={i}
            className={`${ITEM} flex items-center justify-center px-1 leading-[14px] font-bold break-all ${
              done && caughtEnds.has(i)
                ? "border-brand bg-brand text-white"
                : `border-line bg-white ${caughtEnds.has(i) ? "" : "text-muted"}`
            }`}
          >
            {item}
          </p>
        ))}
      >
        <Lines count={game.players.length} className="stroke-brand-line" />
        {game.rungs.map((left, i) => (
          <line
            key={i}
            x1={columnX(left)}
            x2={columnX(left + 1)}
            y1={rungY(i)}
            y2={rungY(i)}
            strokeWidth={2}
            className="stroke-brand-line"
          />
        ))}
        {highlighted.map((column) => (
          <polyline
            key={column}
            points={trails[column].map((point) => `${columnX(point.column)},${point.y}`).join(" ")}
            fill="none"
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-brand"
          />
        ))}
        {!done &&
          game.players.map((id, column) => {
            const now = trails[column].at(-1)!;
            const mine = id === myId;
            return (
              <g key={id} transform={`translate(${columnX(now.column)} ${now.y})`}>
                <circle r={8.25} strokeWidth={1.5} className={`stroke-brand ${mine ? "fill-brand" : "fill-white"}`} />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={`text-[10px] font-bold ${mine ? "fill-white" : "fill-brand"}`}
                >
                  {[...nameOf(id)][0]}
                </text>
              </g>
            );
          })}
      </Board>
      <div className="mt-2 flex gap-2">
        {done ? (
          <>
            {onAgain && (
              <button type="button" className={SECONDARY} onClick={onAgain}>
                다시 하기
              </button>
            )}
            <button type="button" className={PRIMARY} onClick={onClose}>
              채팅으로 돌아가기
            </button>
          </>
        ) : (
          <button type="button" className={PRIMARY} onClick={() => setTime(end)}>
            결과 보기
          </button>
        )}
      </div>
    </>
  );
}

type BoardProps = { names: string[]; highlightedNames?: Set<number>; items: ReactNode[]; children: ReactNode };

// 위에는 이름, 가운데는 사다리, 아래에는 항목
function Board({ names, highlightedNames, items, children }: BoardProps) {
  const row = { gridTemplateColumns: `repeat(${names.length}, minmax(0, 1fr))` };
  const width = names.length * COLUMN;
  return (
    <div className="mt-1.5 rounded-[15px] bg-brand-soft px-2 py-[7px]">
      <div className="mx-auto" style={{ maxWidth: width }}>
        <div className="grid justify-items-center" style={row}>
          {names.map((name, i) => (
            <span
              key={i}
              className={`max-w-full truncate rounded-full px-3 text-xs leading-[22px] font-bold ${
                highlightedNames?.has(i) ? "bg-brand text-white" : ""
              }`}
            >
              {name}
            </span>
          ))}
        </div>
        <svg viewBox={`0 0 ${width} ${LADDER_HEIGHT}`} className="my-[5px] w-full overflow-visible" aria-hidden="true">
          {children}
        </svg>
        <div className="grid" style={row}>
          {items.map((item, i) => (
            <div key={i} className="px-1">
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Lines({ count, className }: { count: number; className: string }) {
  return Array.from({ length: count }, (_, i) => (
    <line key={i} x1={columnX(i)} x2={columnX(i)} y1={0} y2={LADDER_HEIGHT} strokeWidth={2} className={className} />
  ));
}
