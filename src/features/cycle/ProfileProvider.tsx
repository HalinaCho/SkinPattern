import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { CyclePeriod, Profile } from "@/shared/lib/database.types";
import { getCycles, getProfile } from "./api";

interface ProfileState {
  profile: Profile | null;
  cycles: CyclePeriod[];
  loading: boolean;
  error: string | null;
  /** 주기를 추가하거나 설정을 바꾼 뒤 화면 전체를 다시 맞춘다. */
  reload: () => Promise<void>;
  setProfile: (profile: Profile) => void;
}

const ProfileContext = createContext<ProfileState | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [cycles, setCycles] = useState<CyclePeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setError(null);
    try {
      const [nextProfile, nextCycles] = await Promise.all([getProfile(), getCycles()]);
      setProfileState(nextProfile);
      setCycles(nextCycles);
    } catch (err) {
      console.error("[profile] 불러오기 실패", err);
      setError(err instanceof Error ? err.message : "불러오지 못했어요.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const setProfile = useCallback(
    (next: Profile) => {
      setProfileState(next);
      void reload();
    },
    [reload],
  );

  return (
    <ProfileContext.Provider value={{ profile, cycles, loading, error, reload, setProfile }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile(): ProfileState {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile 은 ProfileProvider 안에서만 쓸 수 있습니다.");
  return ctx;
}

/**
 * 온보딩을 마친 사용자만 쓰는 훅. 게이트를 통과한 화면에서만 부른다.
 * 주기가 하나도 없는 상태는 만들 수 없다. (PRD §17)
 */
export function useCycleContext(): {
  profile: Profile;
  cycles: CyclePeriod[];
  latestCycle: CyclePeriod;
} {
  const { profile, cycles } = useProfile();
  const latestCycle = cycles[0];
  if (!profile || !latestCycle) {
    throw new Error("온보딩을 마치지 않은 상태에서 주기 정보를 읽었습니다.");
  }
  return { profile, cycles, latestCycle };
}
