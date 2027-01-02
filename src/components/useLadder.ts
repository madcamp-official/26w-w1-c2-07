import { useCallback, useEffect, useRef, useState } from "react";
import { getLadder, onLadderStart } from "@/lib/api";
import { markLadderSeen, seenLadderId } from "@/lib/ladder-notice";
import type { LadderGame } from "@/lib/types";

type Options = {
  enabled: boolean; // 그룹원인지 확인하기 전에는 불러오지 않는다
  closed: boolean; // 해제된 방에서는 자동으로 열지 않는다
  noticeId: number | undefined; // 마지막 시스템 메시지
};

// 그룹원 누구든 사다리 타기를 시작하면 모두에게 사다리 창을 연다. 그때 없던 사람은 다음에 들어올 때 열린다.
export function useLadder(roomId: string, { enabled, closed, noticeId }: Options) {
  const [game, setGame] = useState<LadderGame | null>(null);
  const [open, setOpen] = useState(false);
  const [playId, setPlayId] = useState<number | null>(null); // 내려가는 모습을 보여줄 게임
  const seenId = useRef<number | null>(null);

  const refresh = useCallback(async () => {
    const latest = await getLadder(roomId);
    if (!latest) return;
    setGame((current) => (current && current.id >= latest.id ? current : latest));
    // 같은 브라우저의 다른 탭에서 먼저 봐도 이 탭에서 열리도록, 저장된 값은 처음 한 번만 읽는다.
    seenId.current ??= seenLadderId();
    if (closed || latest.id <= seenId.current) return;
    seenId.current = latest.id;
    markLadderSeen(latest.id);
    setPlayId(latest.id);
    setOpen(true);
  }, [roomId, closed]);

  useEffect(() => {
    if (!enabled) return;
    return onLadderStart(roomId, () => refresh().catch(() => {})); // 실패해도 대화는 계속한다
  }, [enabled, roomId, refresh]);

  // 시작하면 시스템 메시지도 온다. 실시간 연결이 안 될 때는 주기적으로 불러온 메시지를 보고 연다.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 상태는 응답을 받은 뒤에만 바뀐다
    if (enabled) refresh().catch(() => {});
  }, [enabled, noticeId, refresh]);

  return {
    game,
    open,
    playId,
    refresh,
    show: () => setOpen(true),
    close: () => {
      setOpen(false);
      setPlayId(null);
    },
  };
}
