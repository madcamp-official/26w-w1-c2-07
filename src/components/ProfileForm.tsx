"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getTastes, saveProfile } from "@/lib/api";
import { errorText } from "@/lib/errors";
import { SCHOOLS, TASTE_COUNT, type ProfileInput, type Taste } from "@/lib/types";
import { useFormValidation } from "./useFormValidation";

const CLASS_NUMBERS = [1, 2, 3];
const CATEGORIES = [
  { key: "sports", label: "운동/액티비티" },
  { key: "culture", label: "문화/예술" },
  { key: "indoor", label: "실내/여가" },
  { key: "fandom", label: "관람/덕질" },
  { key: "growth", label: "자기계발/캠프" },
  { key: "food", label: "음식" },
] as const;
const MBTI_AXES = ["EI", "SN", "FT", "JP"];
const chip = "chip rounded-xl border-line px-3 py-2 text-sm font-bold has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand has-focus-visible:outline-brand";
type FieldValidation = Pick<ReturnType<typeof useFormValidation>, "fieldProps" | "error">;

type Props = { profile: ProfileInput | null; onSaved: () => void };

export function ProfileForm({ profile, onSaved }: Props) {
  const [tastes, setTastes] = useState<Taste[] | null>(null);
  const [tasteIds, setTasteIds] = useState<number[]>(profile?.taste_ids ?? []);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const validation = useFormValidation({
    name: { missing: "이름을 입력해 주세요.", invalid: "이름은 공백만 입력할 수 없어요." },
    age: { missing: "나이를 입력해 주세요.", invalid: "15~30 사이의 정수를 입력해 주세요." },
    class_no: { missing: "분반을 선택해 주세요." },
    school: { missing: "학교를 선택해 주세요." },
    gender: { missing: "본인 성별을 선택해 주세요." },
    gender_preference: { missing: "상대 성별 선호를 선택해 주세요." },
    mbti_EI: { missing: "E 또는 I를 선택해 주세요." },
    mbti_SN: { missing: "S 또는 N을 선택해 주세요." },
    mbti_FT: { missing: "F 또는 T를 선택해 주세요." },
    mbti_JP: { missing: "J 또는 P를 선택해 주세요." },
  });

  useEffect(() => {
    getTastes().then(setTastes, (e) => setError(errorText(e)));
  }, []);

  const toggleTaste = (id: number) =>
    setTasteIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    if (tasteIds.length !== TASTE_COUNT) {
      setError(`취향 ${TASTE_COUNT}개를 골라주세요.`);
      return;
    }
    setError("");
    setSaving(true);
    try {
      await saveProfile({
        name: text("name"),
        age: Number(text("age")),
        class_no: Number(text("class_no")),
        school: text("school"),
        mbti: MBTI_AXES.map((axis) => text(`mbti_${axis}`)).join(""),
        gender: text("gender") as ProfileInput["gender"],
        gender_preference: text("gender_preference") as ProfileInput["gender_preference"],
        preferred_mbti: MBTI_AXES.map((axis) => text(`prefer_${axis}`) || "_").join(""),
        taste_ids: tasteIds,
      });
      onSaved();
    } catch (e) {
      setError(errorText(e));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} {...validation.formProps} className="grid items-stretch gap-5 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
      <section className="card order-2 flex flex-col gap-4 md:order-1">
        <h2 className="text-2xl font-black">기본 정보</h2>
        <div className="grid grid-cols-2 gap-3">
          <label className="field">
            이름
            <input
              name="name"
              {...validation.fieldProps("name")}
              className="control"
              defaultValue={profile?.name}
              placeholder="이름 입력 · 최대 5자"
              required
              maxLength={5}
              pattern=".*\S.*"
              title="이름을 입력해주세요."
              autoComplete="name"
            />
            {validation.error("name")}
          </label>

          <label className="field">
              나이
              <input
                name="age"
                {...validation.fieldProps("age")}
                type="number"
                inputMode="numeric"
                className="control"
                defaultValue={profile?.age}
                required
                min={15}
                max={30}
              />
              {validation.error("age")}
            </label>
          <label className="field">
            분반
            <select name="class_no" {...validation.fieldProps("class_no")} className="control" defaultValue={profile?.class_no ?? ""} required>
              <option value="" disabled>
                선택
              </option>
              {CLASS_NUMBERS.map((n) => (
                <option key={n} value={n}>
                  {n}분반
                </option>
              ))}
            </select>
            {validation.error("class_no")}
          </label>

          <label className="field">
            학교
            <select name="school" {...validation.fieldProps("school")} className="control" defaultValue={profile?.school ?? ""} required>
              <option value="" disabled>
                선택
              </option>
              {SCHOOLS.map((school) => (
                <option key={school}>{school}</option>
              ))}
            </select>
            {validation.error("school")}
          </label>

        </div>

        <Choices
          name="gender"
          validation={validation}
          legend="본인 성별"
          options={[
            ["male", "남"],
            ["female", "여"],
          ]}
          value={profile?.gender}
        />
        <MbtiChoices name="mbti" legend="본인 MBTI · 4개 지표 필수" value={profile?.mbti} required validation={validation} />
        <p className="text-sm text-muted">이름, 나이, 분반, 학교, MBTI는 매칭된 그룹원에게 보여요.</p>
        <h2 className="border-t border-line pt-4 text-2xl font-black">상대 선호</h2>
        <Choices
          name="gender_preference"
          validation={validation}
          legend="상대 성별 선호"
          options={[
            ["same", "동성"],
            ["any", "상관없음"],
          ]}
          value={profile?.gender_preference}
        />

        <MbtiChoices name="prefer" legend="상대 MBTI 선호 · 선택 사항" value={profile?.preferred_mbti} />
        <p className="text-sm text-muted">원하는 지표만 골라 주세요.</p>
      </section>

      <section className="card order-1 md:order-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-2xl font-black">내 취향</h2>
          <p className="tag hidden md:inline-flex" aria-live="polite">{tasteIds.length}/{TASTE_COUNT} 선택</p>
        </div>
        <p className="mt-2 text-sm text-muted">6개 분야에서 취향을 정확히 {TASTE_COUNT}개 선택해 주세요.</p>
        {tastes && tasteIds.length > 0 && (
          <div className="mt-4 rounded-xl bg-brand-soft p-3 md:hidden">
            <p className="mb-2 text-xs font-bold text-brand">선택한 취향</p>
            <div className="flex flex-wrap gap-2">
              {tastes.filter((taste) => tasteIds.includes(taste.id)).map((taste) => (
                <button type="button" key={taste.id} onClick={() => toggleTaste(taste.id)} className="tag bg-white" aria-label={`${taste.name} 선택 해제`}>{taste.name}</button>
              ))}
            </div>
          </div>
        )}
        <div className="mt-4 grid gap-x-5 gap-y-4 lg:grid-cols-2">
            {!tastes && !error && <p role="status">취향 목록을 불러오는 중...</p>}
            {tastes &&
              CATEGORIES.map(({ key, label }) => (
                <fieldset key={key}>
                  <legend className="mb-2 text-sm font-medium">{label}</legend>
                  <div className="flex flex-wrap gap-2">
                    {tastes
                      .filter((taste) => taste.category === key)
                      .map((taste) => (
                        <label key={taste.id} className={chip}>
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={tasteIds.includes(taste.id)}
                            disabled={tasteIds.length >= TASTE_COUNT && !tasteIds.includes(taste.id)}
                            onChange={() => toggleTaste(taste.id)}
                          />
                          {taste.name}
                        </label>
                      ))}
            </div>
          </fieldset>
        ))}

        </div>
      </section>

      <div className="sticky bottom-0 z-10 order-3 -mx-5 grid gap-2 border-t border-line bg-white px-5 py-3 md:static md:col-span-2 md:m-0 md:justify-items-end md:border-0 md:bg-transparent md:p-0">
        <p aria-live="polite" className="text-sm font-bold text-brand md:hidden">취향 {Math.min(tasteIds.length, TASTE_COUNT)}/{TASTE_COUNT} 선택</p>
        <div aria-hidden="true" className="grid grid-cols-5 gap-1 md:hidden">
          {Array.from({ length: TASTE_COUNT }, (_, index) => (
            <span key={index} className={`h-1 rounded-full ${index < tasteIds.length ? "bg-brand" : "bg-line"}`} />
          ))}
        </div>
        {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
        <button type="submit" className="action md:min-w-56" disabled={saving || !tastes || tasteIds.length !== TASTE_COUNT}>
          {saving ? "저장하는 중..." : "프로필 저장"}
        </button>
      </div>
    </form>
  );
}

type ChoicesProps = {
  name: string;
  legend: string;
  options: [value: string, label: string][];
  value?: string | null;
  validation: FieldValidation;
};

function Choices({ name, legend, options, value, validation }: ChoicesProps) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([key, label]) => (
          <label key={key} className={chip}>
            <input type="radio" name={name} {...validation.fieldProps(name)} value={key} defaultChecked={value === key} required className="sr-only" />
            {label}
          </label>
        ))}
      </div>
      {validation.error(name)}
    </fieldset>
  );
}

function MbtiChoices({ name, legend, value, required = false, validation }: {
  name: string;
  legend: string;
  value?: string | null;
  required?: boolean;
  validation?: FieldValidation;
}) {
  const [selected, setSelected] = useState(() =>
    MBTI_AXES.map((axis, index) => {
      const letter = value?.[index];
      return letter && axis.includes(letter) ? letter : "";
    }),
  );

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {MBTI_AXES.map((axis, index) => (
          <div
            key={axis}
            role="group"
            aria-label={`${axis[0]} 또는 ${axis[1]}`}
            className="flex overflow-hidden rounded-xl border border-brand-line"
          >
            {Array.from(axis, (letter) => {
              const checked = selected[index] === letter;
              const buttonClass = "grid min-h-9 min-w-8 place-items-center px-2 text-sm font-bold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";
              return required ? (
                <label key={letter} className={`${buttonClass} cursor-pointer has-checked:bg-brand-soft has-checked:text-brand has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-brand`}>
                  <input type="radio" name={`${name}_${axis}`} {...validation?.fieldProps(`${name}_${axis}`)} value={letter} defaultChecked={checked} required className="sr-only" />
                  {letter}
                </label>
              ) : (
                <button
                  key={letter}
                  type="button"
                  className={`${buttonClass} aria-pressed:bg-brand-soft aria-pressed:text-brand`}
                  aria-pressed={checked}
                  onClick={() => setSelected((choices) => choices.map((choice, i) =>
                    i === index ? (choice === letter ? "" : letter) : choice,
                  ))}
                >
                  {letter}
                </button>
              );
            })}
            {!required && <input type="hidden" name={`${name}_${axis}`} value={selected[index]} />}
          </div>
        ))}
      </div>
      {required && MBTI_AXES.map((axis) => (
        <span key={axis}>{validation?.error(`${name}_${axis}`)}</span>
      ))}
    </fieldset>
  );
}
