import { useId, useState, type FormEvent } from "react";

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
type Messages = Record<string, { missing: string; invalid?: string; tooShort?: string }>;

function isField(target: EventTarget): target is Field {
  return target instanceof HTMLInputElement ||
    target instanceof HTMLSelectElement ||
    target instanceof HTMLTextAreaElement;
}

export function useFormValidation(messages: Messages) {
  const id = useId();
  const [errors, setErrors] = useState<Record<string, string>>({});

  function message(field: Field) {
    const copy = messages[field.name];
    if (field.validity.badInput) return copy?.invalid ?? "입력한 값을 확인해 주세요.";
    if (field.validity.valueMissing) return copy?.missing ?? "필수 항목을 입력해 주세요.";
    if (field.validity.tooShort && copy?.tooShort) return copy.tooShort;
    if (field.validity.tooLong && "maxLength" in field) return `최대 ${field.maxLength}자까지 입력해 주세요.`;
    return copy?.invalid ?? "입력한 값을 확인해 주세요.";
  }

  function onInvalidCapture(event: FormEvent<HTMLFormElement>) {
    const field = event.target;
    if (!isField(field)) return;
    event.preventDefault();
    const { name } = field;
    const next = message(field);
    setErrors((current) => ({ ...current, [name]: next }));

    // The browser will not move focus when its default invalid action is canceled.
    const first = Array.from(event.currentTarget.elements).find(
      (control) => isField(control) && control.willValidate && !control.validity.valid,
    );
    if (first === field) field.focus();
  }

  function onChange(event: FormEvent<HTMLFormElement>) {
    const field = event.target;
    if (!isField(field)) return;
    const { name } = field;
    const next = field.validity.valid ? "" : message(field);
    setErrors((current) => {
      if (!current[name] || current[name] === next) return current;
      if (next) return { ...current, [name]: next };
      const remaining = { ...current };
      delete remaining[name];
      return remaining;
    });
  }

  function showError(form: HTMLFormElement, name: string, text: string) {
    setErrors((current) => ({ ...current, [name]: text }));
    const field = form.elements.namedItem(name);
    if (field instanceof HTMLElement) field.focus();
  }

  return {
    formProps: { onInvalidCapture, onChange },
    showError,
    clear: () => setErrors({}),
    fieldProps: (name: string) => ({
      "aria-invalid": errors[name] ? true : undefined,
      "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
    }),
    error: (name: string) => errors[name] && (
      <span id={`${id}-${name}-error`} role="alert" className="block text-xs font-bold text-[#ab2e38]">
        {errors[name]}
      </span>
    ),
  };
}
