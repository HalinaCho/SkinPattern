import { supabase } from "@/shared/lib/supabase";

export type SignInResult = { ok: true } | { ok: false; message: string };

/**
 * 매직링크 발송. 비밀번호를 만들지도 저장하지도 않는다. (PRD §19)
 *
 * 셀프 가입은 Supabase 대시보드에서 꺼둔다. 초대되지 않은 이메일에 대해
 * Supabase 는 사용자 열거를 막기 위해 성공처럼 응답할 수 있으므로,
 * 화면 문구는 "링크를 보냈다"가 아니라 "메일함을 확인해달라"로 둔다.
 */
export async function sendMagicLink(email: string): Promise<SignInResult> {
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      shouldCreateUser: false,
      emailRedirectTo: window.location.origin,
    },
  });

  if (!error) return { ok: true };

  if (error.status === 429) {
    return { ok: false, message: "잠시 후에 다시 시도해주세요." };
  }
  if (error.message.toLowerCase().includes("signups not allowed")) {
    return { ok: false, message: "아직 초대되지 않은 이메일이에요." };
  }
  return { ok: false, message: "링크를 보내지 못했어요. 잠시 후 다시 시도해주세요." };
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}
