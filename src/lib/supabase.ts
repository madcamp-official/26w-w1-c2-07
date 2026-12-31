import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error("Supabase 환경 변수가 없습니다. .env.example을 참고해 .env.local을 만드세요.");
}

export const supabase = createClient(url, key);
