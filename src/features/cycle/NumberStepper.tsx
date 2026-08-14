import styles from "./OnboardingScreen.module.css";

interface Props {
  id: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (next: number) => void;
}

/**
 * 폰에서 숫자 키패드를 띄우는 것보다 스테퍼가 빠르다. 값의 범위가 좁고
 * (21~40, 3~8) 대부분 기본값 근처에서 몇 번만 누르면 된다.
 */
export function NumberStepper({ id, value, min, max, unit, onChange }: Props) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  return (
    <div className={styles.stepper}>
      <button
        type="button"
        className={styles.stepButton}
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= min}
        aria-label={`${unit} 줄이기`}
      >
        −
      </button>

      <div
        className={styles.stepValue}
        id={id}
        role="spinbutton"
        aria-valuenow={value}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuetext={`${value}${unit}`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowRight") {
            e.preventDefault();
            onChange(clamp(value + 1));
          } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
            e.preventDefault();
            onChange(clamp(value - 1));
          }
        }}
      >
        <span className="num">{value}</span>
        <span className={styles.stepUnit}>{unit}</span>
      </div>

      <button
        type="button"
        className={styles.stepButton}
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= max}
        aria-label={`${unit} 늘리기`}
      >
        +
      </button>
    </div>
  );
}
