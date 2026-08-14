import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { updateCycleSettings, updateCycleStartDate } from "./api";
import { addDays, isIsoDate, todayIso, type IsoDate } from "./dates";
import { NumberStepper } from "./NumberStepper";
import { AVG_CYCLE_LENGTH_RANGE, PERIOD_LENGTH_RANGE } from "./phases";
import { cyclePosition, positionLabel } from "./position";
import { useCycleContext, useProfile } from "./ProfileProvider";
import styles from "./OnboardingScreen.module.css";

/**
 * 주기 정보 수정. PRD §12.3
 *
 * 여기서 고치는 "생리 시작일"은 가장 최근 주기의 시작일이다.
 * 수정해도 기존 피부 기록은 삭제되지 않는다 — 피부 기록과 주기는 직접
 * 종속되지 않고 날짜로만 이어져 있다. (PRD §14)
 */
export function CycleSettingsScreen() {
  const navigate = useNavigate();
  const { reload } = useProfile();
  const { profile, cycles, latestCycle } = useCycleContext();

  const today = todayIso();
  const [startDate, setStartDate] = useState<IsoDate>(latestCycle.start_date);
  const [avgCycleLength, setAvgCycleLength] = useState(profile.avg_cycle_length);
  const [periodLength, setPeriodLength] = useState(profile.period_length);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 바로 앞 주기보다는 뒤여야 한다. 앞 주기가 없으면 45일 전까지 허용.
  const previousCycle = cycles[1];
  const earliest = previousCycle ? addDays(previousCycle.start_date, 1) : addDays(today, -45);
  const valid = isIsoDate(startDate) && startDate >= earliest && startDate <= today;

  const changed =
    startDate !== latestCycle.start_date ||
    avgCycleLength !== profile.avg_cycle_length ||
    periodLength !== profile.period_length;

  const preview = valid
    ? cyclePosition({ startDate, onDate: today, avgCycleLength, periodLength })
    : null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!valid || !changed || saving) return;

    setSaving(true);
    setError(null);
    try {
      if (startDate !== latestCycle.start_date) {
        await updateCycleStartDate(latestCycle.id, startDate);
      }
      if (
        avgCycleLength !== profile.avg_cycle_length ||
        periodLength !== profile.period_length
      ) {
        await updateCycleSettings({ avgCycleLength, periodLength });
      }
      await reload();
      navigate("/", { replace: true });
    } catch (err) {
      console.error("[cycle] 주기 정보 수정 실패", err);
      setError(
        err instanceof Error
          ? `저장하지 못했어요. (${err.message})`
          : "저장하지 못했어요. 잠시 후 다시 시도해주세요.",
      );
      setSaving(false);
    }
  }

  return (
    <main className={styles.screen} style={{ minHeight: "auto", padding: 0 }}>
      <div className={styles.head}>
        <h1 className={styles.title}>주기 정보 수정</h1>
        <p className={styles.sub}>
          주기 기준과 시기 구간이 다시 계산돼요. 기존 피부 기록은 삭제되지 않아요.
        </p>
      </div>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="settings-start">
            생리 시작일
          </label>
          <input
            id="settings-start"
            className={styles.control}
            type="date"
            value={startDate}
            min={earliest}
            max={today}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <span className={styles.hint}>가장 최근 주기의 시작일이에요.</span>
        </div>

        <div className={styles.field}>
          <span className={styles.label}>평균 생리주기</span>
          <NumberStepper
            id="settings-avg"
            value={avgCycleLength}
            min={AVG_CYCLE_LENGTH_RANGE.min}
            max={AVG_CYCLE_LENGTH_RANGE.max}
            unit="일"
            onChange={setAvgCycleLength}
          />
        </div>

        <div className={styles.field}>
          <span className={styles.label}>생리 기간</span>
          <NumberStepper
            id="settings-period"
            value={periodLength}
            min={PERIOD_LENGTH_RANGE.min}
            max={PERIOD_LENGTH_RANGE.max}
            unit="일"
            onChange={setPeriodLength}
          />
        </div>

        {preview && (
          <div className={styles.preview}>
            <span className={styles.previewLabel}>바꾸면 지금은</span>
            <span className={styles.previewValue}>{positionLabel(preview)}</span>
          </div>
        )}

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        <button type="submit" className={styles.submit} disabled={!valid || !changed || saving}>
          {saving ? "저장하는 중…" : "변경하기"}
        </button>
      </form>
    </main>
  );
}
