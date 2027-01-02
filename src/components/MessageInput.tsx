"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { errorText } from "@/lib/errors";

type Props = { onSend: (body: string) => Promise<void> };

export function MessageInput({ onSend }: Props) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError("");
    try {
      await onSend(body);
      setText(""); // 실패하면 입력한 내용을 남긴다
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // 한글을 조합하는 중의 Enter는 전송이 아니다. (Safari는 keyCode 229로만 알 수 있다)
    const composing = event.nativeEvent.isComposing || event.keyCode === 229;
    if (event.key === "Enter" && !event.shiftKey && !composing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="border-t border-gray-300 p-3">
      {error && (
        <p role="alert" className="mb-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="flex items-end gap-2">
        <textarea
          aria-label="메시지"
          placeholder="메시지를 입력하세요"
          className="input resize-none"
          rows={1}
          maxLength={500}
          value={text}
          readOnly={sending}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button type="submit" className="btn shrink-0" disabled={sending || !text.trim()}>
          전송
        </button>
      </div>
    </form>
  );
}
