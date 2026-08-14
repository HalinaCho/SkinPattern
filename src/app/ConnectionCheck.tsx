import { useEffect, useState } from "react";
import { supabase } from "@/shared/lib/supabase";
import { useSession } from "@/features/auth/SessionProvider";
import { signOut } from "@/features/auth/api";
import styles from "./ConnectionCheck.module.css";

const TABLES = ["profiles", "cycle_periods", "daily_skin_logs", "skin_photos"] as const;
type TableName = (typeof TABLES)[number];

type Count = { value: number } | { error: string };

/**
 * Phase 1 검증용 임시 화면. Phase 3 에서 진짜 Home 으로 교체한다.
 *
 * 확인하는 것: 로그인한 계정이 자기 행만 세는가.
 * 두 계정으로 각각 로그인해 서로의 데이터가 잡히지 않으면 RLS 가 살아 있다.
 */
export function ConnectionCheck() {
  const { session } = useSession();
  const [counts, setCounts] = useState<Record<TableName, Count> | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      const entries = await Promise.all(
        TABLES.map(async (table) => {
          const { count, error } = await supabase
            .from(table)
            .select("*", { count: "exact", head: true });
          const result: Count = error ? { error: error.message } : { value: count ?? 0 };
          return [table, result] as const;
        }),
      );
      if (active) setCounts(Object.fromEntries(entries) as Record<TableName, Count>);
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className={styles.wrap}>
      <div className={styles.banner}>
        <strong>Phase 1 연결 확인 화면입니다.</strong> 진짜 Home 은 Phase 3 에서 만듭니다. 다른
        계정으로도 로그인해서 아래 숫자가 서로 섞이지 않는지 확인해주세요.
      </div>

      <div className={styles.card}>
        <span className={styles.label}>로그인 계정</span>
        <span className={styles.email}>{session?.user.email ?? "—"}</span>
      </div>

      <div className={styles.card}>
        <span className={styles.label}>내 데이터 행 수</span>
        <div className={styles.rows}>
          {TABLES.map((table) => {
            const c = counts?.[table];
            return (
              <div key={table} className={styles.row}>
                <span className={styles.rowName}>{table}</span>
                {c === undefined ? (
                  <span className={styles.rowValue}>…</span>
                ) : "error" in c ? (
                  <span className={styles.rowError}>{c.error}</span>
                ) : (
                  <span className={`${styles.rowValue} num`}>{c.value}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <button type="button" className={styles.button} onClick={() => void signOut()}>
        로그아웃
      </button>
    </div>
  );
}
