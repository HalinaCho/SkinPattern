import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { createCycle } from "./api";
import { addDays, formatMonthDay, isIsoDate, todayIso, type IsoDate } from "./dates";
import { useCycleContext, useProfile } from "./ProfileProvider";
import styles from "./OnboardingScreen.module.css";

/**
 * 생리 시작 기록. PRD §9
 *
 * 온보딩은 첫 주기 하나만 만든다. 두 번째부터는 이 화면으로 들어온다.
 * 이 경로가 없으면 §16 동일 시기 비교가 영영 작동하지 않는다.
 */
export function StartCycleScreen() {
  const navigate = useNavigate();
  const { reload } = useProfile();
  const { latestCycle } = useCycleContext();

  const today = todayIso();
  const [startDate, setStartDate] = useState<IsoDate>(today);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 직전 주기 시작일과 같거나 앞선 날짜는 고를 수 없다. 미래도 안 된다.
  const earliest = addDays(latestCycle.start_date, 1);
  const valid = isIsoDate(startDate) && startDate >= earliest && startDate <= today;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!valid || saving) return;

    setSaving(true);
    setError(null);
    try {
      await createCycle(startDate);
      await reload();
      navigate("/", { replace: true });
    } catch (err) {
      console.error("[cycle] 생리 시작 기록 실패", err);
      setError(
        err instanceof Error
          ? `기록하지 못했어요. (${err.message})`
          : "기록하지 못했어요. 잠시 후 다시 시도해주세요.",
      );
      setSaving(false);
    }
  }

  return (
    <main className={styles.screen} style={{ minHeight: "auto", padding: 0 }}>
      <div className={styles.head}>
        <h1 className={styles.title}>생리 시작</h1>
        <p className={styles.sub}>
          이 날짜가 새 주기의 <span className="num">1</span>일차가 돼요. 이전 주기의 기록은 그대로
          남아요.
        </p>
      </div>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="cycle-start">
            시작한 날짜
          </label>
          <input
            id="cycle-start"
            className={styles.control}
            type="date"
            value={startDate}
            min={earliest}
            max={today}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <span className={styles.hint}>
            며칠 지나서 기록해도 괜찮아요. 지난 주기는 {formatMonthDay(latestCycle.start_date)}에
            시작했어요.
          </span>
        </div>

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        <button type="submit" className={styles.submit} disabled={!valid || saving}>
          {saving ? "기록하는 중…" : "기록하기"}
        </button>
      </form>
    </main>
  );
}
