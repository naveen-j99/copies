import { useEffect, useState } from "react";
import { NavLink, Navigate, Outlet, Route, Routes } from "react-router-dom";

import SignIn from "@/screens/SignIn";
import Tasks from "@/screens/Tasks";
import TaskDetail from "@/screens/TaskDetail";
import { api } from "@/api/client";

// AC-003 / NFR-003: the dashboard route is only reachable with a valid session. The
// guard checks GET /auth/me before any screen behind it renders, and renders nothing
// of the dashboard while that check is in flight or once it has failed.
type GuardStatus = "checking" | "authed" | "unauthed";

function RequireAuth() {
  const [status, setStatus] = useState<GuardStatus>("checking");

  useEffect(() => {
    let active = true;
    api
      .GET("/auth/me")
      .then(({ data, error }) => {
        if (!active) return;
        setStatus(data && !error ? "authed" : "unauthed");
      })
      .catch(() => {
        if (active) setStatus("unauthed");
      });
    return () => {
      active = false;
    };
  }, []);

  if (status === "checking") return null;
  if (status === "unauthed") return <Navigate to="/sign-in" replace />;
  return <Outlet />;
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    "block rounded-[var(--brand-radius)] px-3 py-2 text-sm font-medium transition-colors",
    isActive ? "bg-[var(--brand-hover)] text-[var(--brand-fg)]" : "text-[var(--brand-fg-muted)]",
  ].join(" ");

// The screens behind sign-in render inside the side menu. Login and the other
// screens shown before sign-in render on their own, with no menu around them.
function Shell() {
  return (
    <div className="flex min-h-screen">
      <aside
        className="w-56 shrink-0 border-r p-4"
        style={{
          backgroundColor: "var(--brand-surface)",
          borderColor: "var(--brand-border)",
        }}
      >
        <p
          className="mb-4 px-3 text-sm font-semibold"
          style={{ fontFamily: "var(--brand-font-heading)" }}
        >
          {"copies"}
        </p>
        <nav className="flex flex-col gap-1">
          <NavLink to="/tasks" className={navLinkClass}>
            {"My tasks"}
          </NavLink>
          <NavLink to="/task-detail" className={navLinkClass}>
            {"Task detail"}
          </NavLink>
        </nav>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/sign-in" element={<SignIn />} />
      <Route element={<RequireAuth />}>
        <Route element={<Shell />}>
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/task-detail" element={<TaskDetail />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/sign-in" replace />} />
    </Routes>
  );
}
