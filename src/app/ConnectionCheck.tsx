import { Link } from "react-router-dom";
import { useSession } from "@/features/auth/SessionProvider";
import { signOut } from "@/features/auth/api";
import { formatMonthDay, todayIso } from "@/features/cycle/dates";
import { PHASE_LABEL } from "@/features/cycle/phases";
import { cyclePosition, positionLabel } from "@/features/cycle/position";
import { useCycleContext } from "@/features/cycle/ProfileProvider";
import styles from "./ConnectionCheck.module.css";

/**
 * Phase 2 시점의 임시 Home. Phase 4 에서 주기 띠가 있는 진짜 Home 으로 교체된다.
 *
 * 지금 확인하는 것: 주기 계산이 실제 데이터 위에서 맞게 도는가,
 * 생리 시작 기록과 주기 정보 수정으로 들어가는 길이 있는가.
 */
export function ConnectionCheck() {
  const { session } = useSession();
  const { profile, cycles, latestCycle } = useCycleContext();

  const today = todayIso();
  const position = cyclePosition({
    startDate: latestCycle.start_date,
    onDate: today,
    avgCycleLength: profile.avg_cycle_length,
    periodLength: profile.period_length,
  });

  // 예상일이 가까워지거나 지나면 새 주기를 기록할 때가 된 것이다. (PRD §7.2 상태 D)
  const dueSoon = position.daysOverdue > 0 || position.day >= profile.avg_cycle_length - 1;

  return (
    <div className={styles.wrap}>
      <div className={styles.banner}>
        <strong>Phase 2 임시 화면입니다.</strong> 주기 띠가 있는 진짜 Home 은 Phase 4 에서
        만듭니다.
      </div>

      <div className={styles.card}>
        <span className={styles.label}>오늘</span>
        <span className={styles.email}>{formatMonthDay(today)}</span>
        <span style={{ fontSize: 16, color: "var(--ink-2)" }}>{positionLabel(position)}</span>
      </div>

      {dueSoon && (
        <div className={styles.card}>
          <span className={styles.label}>생리가 시작됐나요?</span>
          <Link to="/cycle/start" className={styles.button} style={{ display: "block", textAlign: "center", lineHeight: "48px", textDecoration: "none" }}>
            오늘부터 새 주기 기록
          </Link>
        </div>
      )}

      <div className={styles.card}>
        <span className={styles.label}>주기 정보</span>
        <div className={styles.rows}>
          <div className={styles.row}>
            <span className={styles.rowName}>이번 주기 시작</span>
            <span className={styles.rowValue}>{formatMonthDay(latestCycle.start_date)}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowName}>주기 안에서</span>
            <span className={`${styles.rowValue} num`}>{position.day}일차</span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowName}>현재 시기</span>
            <span className={styles.rowValue}>{PHASE_LABEL[position.phase]}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowName}>다음 예상 생리일</span>
            <span className={styles.rowValue}>{formatMonthDay(position.expectedNextStart)}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowName}>평균 주기 · 생리 기간</span>
            <span className={styles.rowValue}>
              <span className="num">{profile.avg_cycle_length}</span>일 ·{" "}
              <span className="num">{profile.period_length}</span>일
            </span>
          </div>
          <div className={styles.row}>
            <span className={styles.rowName}>기록된 주기</span>
            <span className={`${styles.rowValue} num`}>{cycles.length}</span>
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <span className={styles.label}>계정</span>
        <span className={styles.email}>{session?.user.email ?? "—"}</span>
      </div>

      <Link
        to="/cycle/settings"
        className={styles.button}
        style={{ display: "block", textAlign: "center", lineHeight: "48px", textDecoration: "none" }}
      >
        주기 정보 수정
      </Link>

      <button type="button" className={styles.button} onClick={() => void signOut()}>
        로그아웃
      </button>
    </div>
  );
}
