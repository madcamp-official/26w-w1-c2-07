import { useCallback, useEffect, useRef, useState } from "react";
import { errorText } from "@/lib/errors";

const REFRESH_MS = 15_000;

export function useRoomResource<T>(
  roomId: string,
  enabled: boolean,
  read: (roomId: string) => Promise<T>,
  subscribe: (roomId: string, refresh: () => void) => () => void,
) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const request = useRef(0);
  const refresh = useCallback(async () => {
    const id = ++request.current;
    try {
      const next = await read(roomId);
      if (request.current !== id) return;
      setData(next);
      setError("");
    } catch (failure) {
      if (request.current === id) setError(errorText(failure));
    }
  }, [read, roomId]);

  useEffect(() => {
    if (!enabled) return;
    const refreshVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    refreshVisible();
    const unsubscribe = subscribe(roomId, refresh);
    const timer = setInterval(refreshVisible, REFRESH_MS);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      request.current += 1;
      unsubscribe();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [enabled, refresh, roomId, subscribe]);

  return { data, error, refresh };
}
