"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getTastes, saveProfile } from "@/lib/api";
import { errorText } from "@/lib/errors";
import { clearJoinCode, getJoinCode } from "@/lib/join-code";
import type { ProfileInput, Taste } from "@/lib/types";

const MBTI_TYPES = ["E", "I"].flatMap((a) =>
  ["N", "S"].flatMap((b) => ["F", "T"].flatMap((c) => ["J", "P"].map((d) => a + b + c + d))),
);
const CLASS_NUMBERS = Array.from({ length: 10 }, (_, i) => i + 1);
const CATEGORIES = [
  { key: "sports", label: "운동/액티비티" },
  { key: "culture", label: "문화/예술" },
  { key: "indoor", label: "실내/여가" },
  { key: "fandom", label: "관람/덕질" },
  { key: "growth", label: "자기계발/캠프" },
  { key: "food", label: "음식" },
] as const;
const MIN_TASTES = 3;
const MAX_TASTES = 5;
const MBTI_AXES = ["EI", "SN", "FT", "JP"];

type Props = { profile: ProfileInput | null; onSaved: () => void };

export function ProfileForm({ profile, onSaved }: Props) {
  const [tastes, setTastes] = useState<Taste[] | null>(null);
  const [tasteIds, setTasteIds] = useState<number[]>(profile?.taste_ids ?? []);
  const [askJoinCode, setAskJoinCode] = useState(() => !profile && !getJoinCode());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getTastes().then(setTastes, (e) => setError(errorText(e)));
  }, []);

  const toggleTaste = (id: number) =>
    setTasteIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    if (tasteIds.length < MIN_TASTES) {
      setError(`취향을 ${MIN_TASTES}~${MAX_TASTES}개 골라주세요.`);
      return;
    }
    setError("");
    setSaving(true);
    try {
      await saveProfile(
        {
          name: text("name"),
          age: Number(text("age")),
          class_no: Number(text("class_no")),
          mbti: text("mbti") || null,
          gender: text("gender") as ProfileInput["gender"],
          gender_preference: text("gender_preference") as ProfileInput["gender_preference"],
          preferred_mbti: MBTI_AXES.map((axis) => text(`prefer_${axis}`) || "_").join(""),
          taste_ids: tasteIds,
        },
        profile ? null : askJoinCode ? text("join_code") : getJoinCode(),
      );
      onSaved();
    } catch (e) {
      if (e instanceof Error && e.message === "BAD_JOIN_CODE") {
        clearJoinCode();
        setAskJoinCode(true);
      }
      setError(errorText(e));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <label className="field">
        이름
        <input
          name="name"
          className="input"
          defaultValue={profile?.name}
          required
          maxLength={20}
          pattern=".*\S.*"
          title="이름을 입력해주세요."
          autoComplete="name"
        />
      </label>

      <div className="grid grid-cols-2 gap-4">
        <label className="field">
          나이
          <input
            name="age"
            type="number"
            inputMode="numeric"
            className="input"
            defaultValue={profile?.age}
            required
            min={15}
            max={100}
          />
        </label>
        <label className="field">
          분반
          <select name="class_no" className="input" defaultValue={profile?.class_no ?? ""} required>
            <option value="" disabled>
              선택
            </option>
            {CLASS_NUMBERS.map((n) => (
              <option key={n} value={n}>
                {n}분반
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="field">
        MBTI
        <select name="mbti" className="input" defaultValue={profile?.mbti ?? ""}>
          <option value="">모름</option>
          {MBTI_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
      </label>

      <Choices
        name="gender"
        legend="성별"
        options={[
          ["male", "남"],
          ["female", "여"],
        ]}
        value={profile?.gender}
      />
      <Choices
        name="gender_preference"
        legend="어떤 그룹이 좋으세요?"
        options={[
          ["same", "동성끼리만 만나고 싶어요"],
          ["any", "성별은 상관없어요"],
        ]}
        value={profile?.gender_preference}
      />

      <fieldset>
        <legend className="mb-2 text-sm font-medium">만나고 싶은 MBTI (선택)</legend>
        <div className="grid grid-cols-4 gap-2">
          {MBTI_AXES.map((axis, i) => (
            <select
              key={axis}
              name={`prefer_${axis}`}
              aria-label={`${axis[0]} 또는 ${axis[1]} 선호`}
              className="input px-1"
              defaultValue={profile?.preferred_mbti[i].replace("_", "") ?? ""}
            >
              <option value="">무관</option>
              <option>{axis[0]}</option>
              <option>{axis[1]}</option>
            </select>
          ))}
        </div>
      </fieldset>

      <p className="text-sm font-medium" aria-live="polite">
        취향 {MIN_TASTES}~{MAX_TASTES}개 선택 ({tasteIds.length}/{MAX_TASTES})
      </p>
      {!tastes && !error && <p role="status">취향 목록을 불러오는 중...</p>}
      {tastes &&
        CATEGORIES.map(({ key, label }) => (
          <fieldset key={key}>
            <legend className="mb-2 text-sm font-medium">{label}</legend>
            <div className="flex flex-wrap gap-2">
              {tastes
                .filter((taste) => taste.category === key)
                .map((taste) => (
                  <label key={taste.id} className="chip">
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={tasteIds.includes(taste.id)}
                      disabled={tasteIds.length >= MAX_TASTES && !tasteIds.includes(taste.id)}
                      onChange={() => toggleTaste(taste.id)}
                    />
                    {taste.name}
                  </label>
                ))}
            </div>
          </fieldset>
        ))}

      {askJoinCode && (
        <label className="field">
          참여 코드
          <input name="join_code" className="input" required autoComplete="off" />
        </label>
      )}

      <p className="text-sm text-gray-600">이름, 나이, 분반, MBTI는 매칭된 그룹원에게 보여요.</p>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button type="submit" className="btn" disabled={saving || !tastes}>
        {saving ? "저장하는 중..." : "저장"}
      </button>
    </form>
  );
}

type ChoicesProps = {
  name: string;
  legend: string;
  options: [value: string, label: string][];
  value?: string | null;
};

function Choices({ name, legend, options, value }: ChoicesProps) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([key, label]) => (
          <label key={key} className="chip">
            <input type="radio" name={name} value={key} defaultChecked={value === key} required className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
