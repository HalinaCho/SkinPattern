import { useState, type FormEvent } from "react";
import type { Profile } from "@/shared/lib/database.types";
import { completeOnboarding } from "./api";
import { addDays, isIsoDate, todayIso, type IsoDate } from "./dates";
import { NumberStepper } from "./NumberStepper";
import { cyclePosition, positionLabel } from "./position";
import { AVG_CYCLE_LENGTH_RANGE, PERIOD_LENGTH_RANGE } from "./phases";
import styles from "./OnboardingScreen.module.css";

/**
 * 온보딩. PRD §12.2
 *
 * 세 값 모두 필수다. 입력 전에는 Home 에 진입하지 않는다.
 * 저장은 RPC 하나로 프로필과 첫 주기를 함께 만든다.
 */
export function OnboardingScreen({ onDone }: { onDone: (profile: Profile) => void }) {
  const today = todayIso();
  // 45일 전까지만. 그보다 오래된 날짜는 주기를 여러 번 건너뛴 것이라
  // 현재 위치를 계산해도 의미가 없다.
  const earliest = addDays(today, -45);

  const [startDate, setStartDate] = useState<IsoDate | "">("");
  const [avgCycleLength, setAvgCycleLength] = useState<number>(AVG_CYCLE_LENGTH_RANGE.default);
  const [periodLength, setPeriodLength] = useState<number>(PERIOD_LENGTH_RANGE.default);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dateValid =
    startDate !== "" && isIsoDate(startDate) && startDate <= today && startDate >= earliest;

  const preview = dateValid
    ? cyclePosition({ startDate, onDate: today, avgCycleLength, periodLength })
    : null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!dateValid || saving) return;

    setSaving(true);
    setError(null);
    try {
      const profile = await completeOnboarding({ startDate, avgCycleLength, periodLength });
      onDone(profile);
    } catch (err) {
      console.error("[onboarding] 저장 실패", err);
      setError(
        err instanceof Error
          ? `저장하지 못했어요. (${err.message})`
          : "저장하지 못했어요. 잠시 후 다시 시도해주세요.",
      );
      setSaving(false);
    }
  }

  return (
    <main className={styles.screen}>
      <div className={styles.head}>
        <h1 className={styles.title}>
          기록을 시작하기 전에
          <br />세 가지만 알려주세요
        </h1>
        <p className={styles.sub}>나중에 언제든 고칠 수 있어요.</p>
      </div>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="start-date">
            최근 생리가 시작된 날짜
          </label>
          <input
            id="start-date"
            className={styles.control}
            type="date"
            value={startDate}
            min={earliest}
            max={today}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <span className={styles.hint}>이 날짜가 주기의 기준점이 돼요.</span>
        </div>

        <div className={styles.field}>
          <span className={styles.label}>평균 생리주기</span>
          <NumberStepper
            id="avg-cycle"
            value={avgCycleLength}
            min={AVG_CYCLE_LENGTH_RANGE.min}
            max={AVG_CYCLE_LENGTH_RANGE.max}
            unit="일"
            onChange={setAvgCycleLength}
          />
          <span className={styles.hint}>
            생리 시작일부터 다음 생리 시작일까지예요. 모르겠으면{" "}
            <span className="num">28</span>일로 두세요.
          </span>
        </div>

        <div className={styles.field}>
          <span className={styles.label}>생리 기간</span>
          <NumberStepper
            id="period-length"
            value={periodLength}
            min={PERIOD_LENGTH_RANGE.min}
            max={PERIOD_LENGTH_RANGE.max}
            unit="일"
            onChange={setPeriodLength}
          />
          <span className={styles.hint}>생리가 며칠 동안 계속되는지예요.</span>
        </div>

        {preview && (
          <div className={styles.preview}>
            <span className={styles.previewLabel}>지금은</span>
            <span className={styles.previewValue}>{positionLabel(preview)}</span>
            <span className={styles.previewNote}>
              입력한 주기 길이로 계산한 값이라 실제와 며칠 다를 수 있어요.
            </span>
          </div>
        )}

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        <button type="submit" className={styles.submit} disabled={!dateValid || saving}>
          {saving ? "저장하는 중…" : "시작하기"}
        </button>
      </form>
    </main>
  );
}
