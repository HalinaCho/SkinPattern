/**
 * 환경 변수를 한 곳에서만 읽는다.
 * 값이 없으면 앱이 조용히 반쯤 동작하는 대신 즉시 멈춘다 — Supabase 설정을
 * 빠뜨린 채로 로그인 화면까지 갔다가 나중에 실패하는 쪽이 디버깅이 더 어렵다.
 */

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `환경 변수 ${name} 가 없습니다. .env.local 을 만들고 값을 채워주세요. (.env.example 참고)`,
    );
  }
  return value;
}

export const env = {
  supabaseUrl: required("VITE_SUPABASE_URL", import.meta.env.VITE_SUPABASE_URL),
  supabaseAnonKey: required("VITE_SUPABASE_ANON_KEY", import.meta.env.VITE_SUPABASE_ANON_KEY),
} as const;
