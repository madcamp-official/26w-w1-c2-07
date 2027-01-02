"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { errorText } from "@/lib/errors";
import { useFormValidation } from "./useFormValidation";

type Props = { onSend: (body: string) => Promise<void> };

export function MessageInput({ onSend }: Props) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const validation = useFormValidation({});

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
    <form onSubmit={handleSubmit} {...validation.formProps} className="mt-3">
      {error && (
        <p role="alert" className="mb-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="flex items-end gap-2">
        <textarea
          aria-label="메시지"
          name="message"
          placeholder="메시지 입력 · 최대 500자"
          className="control resize-none"
          rows={1}
          maxLength={500}
          value={text}
          readOnly={sending}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
          {...validation.fieldProps("message")}
        />
        <button type="submit" className="action shrink-0" disabled={sending || !text.trim()}>
          보내기
        </button>
      </div>
      {validation.error("message")}
    </form>
  );
}
