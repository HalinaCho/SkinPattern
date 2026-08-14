import { createClient } from "@supabase/supabase-js";
import { env } from "./env";
import type { Database } from "./database.types";

export const supabase = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
  auth: {
    // 매직링크는 URL 해시로 돌아온다. 세션을 잡은 뒤 주소창을 정리한다.
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true,
    flowType: "pkce",
  },
});
