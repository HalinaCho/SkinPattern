/**
 * Phase 2~3 에서 실제 화면으로 교체된다.
 * 하단 네비가 3탭이므로 라우트 3개가 필요해 자리만 잡아둔 것이다.
 */
export function Placeholder({ title, phase }: { title: string; phase: string }) {
  return (
    <section>
      <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600, letterSpacing: "-0.01em" }}>
        {title}
      </h1>
      <p style={{ marginTop: "var(--space-2)", fontSize: 14, color: "var(--ink-2)" }}>
        {phase}에서 만듭니다.
      </p>
    </section>
  );
}
