import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SessionProvider, useSession } from "@/features/auth/SessionProvider";
import { SignInScreen } from "@/features/auth/SignInScreen";
import { CycleSettingsScreen } from "@/features/cycle/CycleSettingsScreen";
import { OnboardingScreen } from "@/features/cycle/OnboardingScreen";
import { ProfileProvider, useProfile } from "@/features/cycle/ProfileProvider";
import { StartCycleScreen } from "@/features/cycle/StartCycleScreen";
import { AppLayout } from "./AppLayout";
import { ConnectionCheck } from "./ConnectionCheck";
import { Placeholder } from "./Placeholder";

/** 온보딩을 마쳤는지에 따라 갈라진다. profile 행의 존재가 곧 완료다. */
function ProfileGate() {
  const { profile, cycles, loading, error, setProfile } = useProfile();

  if (loading) return null;

  if (error) {
    return (
      <main style={{ maxWidth: "var(--max-width)", margin: "0 auto", padding: "var(--space-7) var(--space-4)" }}>
        <p style={{ color: "var(--danger)" }}>기록을 불러오지 못했어요. ({error})</p>
      </main>
    );
  }

  // 주기가 하나도 없으면 온보딩이 끝나지 않은 것으로 본다. RPC 가 둘을 한
  // 트랜잭션에 만들지만, 과거 데이터나 수동 삭제로 어긋날 수 있다.
  if (!profile || cycles.length === 0) {
    return <OnboardingScreen onDone={setProfile} />;
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<ConnectionCheck />} />
        <Route path="cycle/start" element={<StartCycleScreen />} />
        <Route path="cycle/settings" element={<CycleSettingsScreen />} />
        <Route path="log" element={<Placeholder title="기록" phase="Phase 3" />} />
        <Route path="timeline" element={<Placeholder title="Timeline" phase="Phase 4" />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function Gate() {
  const { session, loading } = useSession();

  // 세션 확인 전에는 아무것도 그리지 않는다. 로그인 화면이 깜빡였다 사라지면
  // 이미 로그인한 사용자에게 "로그아웃됐나?" 하는 인상을 준다.
  if (loading) return null;
  if (!session) return <SignInScreen />;

  return (
    <ProfileProvider>
      <ProfileGate />
    </ProfileProvider>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <Gate />
      </SessionProvider>
    </BrowserRouter>
  );
}
