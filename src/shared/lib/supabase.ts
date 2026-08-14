import { createClient } from "@supabase/supabase-js";
import { env } from "./env";
import type { Database } from "./database.types";

export const supabase = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
  auth: {
    // 매직링크는 URL 해시로 돌아온다. 세션을 잡은 뒤 주소창을 정리한다.
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true,

    // pkce 를 쓰지 않는다.
    //
    // PKCE 는 로그인을 시작한 브라우저가 만든 code verifier 를 저장해뒀다가
    // 돌아온 code 와 짝을 맞춘다. 그런데 대시보드에서 보낸 초대 메일은
    // 브라우저가 시작한 것이 아니라 짝이 될 verifier 가 없다. 링크를 눌러도
    // 세션이 만들어지지 않는다.
    //
    // 이 앱은 서버 없는 SPA 라 PKCE 의 이점(서버에서 code 교환)이 없다.
    flowType: "implicit",
  },
});
