import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { SessionProvider, useSession } from "@/features/auth/SessionProvider";
import { SignInScreen } from "@/features/auth/SignInScreen";
import { AppLayout } from "./AppLayout";
import { ConnectionCheck } from "./ConnectionCheck";
import { Placeholder } from "./Placeholder";

function Gate() {
  const { session, loading } = useSession();

  // 세션 확인 전에는 아무것도 그리지 않는다. 로그인 화면이 깜빡였다 사라지면
  // 이미 로그인한 사용자에게 "로그아웃됐나?" 하는 인상을 준다.
  if (loading) return null;

  if (!session) return <SignInScreen />;

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<ConnectionCheck />} />
        <Route path="log" element={<Placeholder title="기록" phase="Phase 3" />} />
        <Route path="timeline" element={<Placeholder title="Timeline" phase="Phase 4" />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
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
