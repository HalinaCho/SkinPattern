import { NavLink, Outlet } from "react-router-dom";
import styles from "./AppLayout.module.css";

const TABS = [
  { to: "/", label: "Home", end: true },
  { to: "/log", label: "기록", end: false },
  { to: "/timeline", label: "Timeline", end: false },
] as const;

/** Pattern 탭은 MVP 에 없다. (PRD §6) */
export function AppLayout() {
  return (
    <div className={styles.shell}>
      <main className={styles.content}>
        <Outlet />
      </main>

      <nav className={styles.nav} aria-label="주요 화면">
        <div className={styles.navInner}>
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                isActive ? `${styles.tab} ${styles.tabActive}` : styles.tab
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
