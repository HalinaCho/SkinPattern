import { useState, type FormEvent } from "react";
import { sendMagicLink } from "./api";
import styles from "./SignInScreen.module.css";

type Phase = "idle" | "sending" | "sent";

export function SignInScreen() {
  const [email, setEmail] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);

  const canSubmit = email.includes("@") && phase !== "sending";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setPhase("sending");
    setError(null);

    const result = await sendMagicLink(email);
    if (result.ok) {
      setPhase("sent");
    } else {
      setError(result.message);
      setPhase("idle");
    }
  }

  return (
    <main className={styles.screen}>
      <div className={styles.head}>
        <h1 className={styles.title}>피부 패턴</h1>
        <p className={styles.sub}>
          생리주기 위에 피부 기록을 쌓아, 같은 시기의 나와 비교해요.
        </p>
      </div>

      {phase === "sent" ? (
        <>
          <div className={styles.sent}>
            메일함을 확인해주세요. 링크를 누르면 바로 시작해요.
          </div>
          <p className={styles.note}>
            메일이 안 보이면 스팸함도 확인해보세요. 초대되지 않은 이메일에는 링크가 가지 않아요.
          </p>
          <button
            type="button"
            className={styles.button}
            onClick={() => setPhase("idle")}
          >
            다른 이메일로 다시 받기
          </button>
        </>
      ) : (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <label className={styles.label} htmlFor="email">
            이메일
          </label>
          <input
            id="email"
            className={styles.input}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          {error && (
            <div className={styles.error} role="alert">
              {error}
            </div>
          )}

          <button type="submit" className={styles.button} disabled={!canSubmit}>
            {phase === "sending" ? "보내는 중…" : "로그인 링크 받기"}
          </button>

          <p className={styles.note}>비밀번호는 만들지 않아요. 메일로 온 링크로 로그인해요.</p>
        </form>
      )}
    </main>
  );
}
