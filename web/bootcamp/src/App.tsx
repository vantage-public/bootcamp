// The router. Tools mount their own routes from src/tools/registry.ts (inside ProjectLayout);
// personal pages live in src/pages/my/. Add a top-level route here only for a new screen.
// Every screen is loaded on first visit (route-level code splitting): use lazyNamed() for a new one.
import { Suspense, lazy, type ComponentType } from "react";
import { Route, Routes } from "react-router";
import { AppShell } from "@/shell/AppShell";
import { SignIn } from "@/pages/auth/SignIn";
import { Loading } from "@/components/EmptyState";

/** React.lazy for a module's named export: lazyNamed(() => import("./X"), "X"). */
function lazyNamed<M extends Record<string, unknown>, K extends keyof M>(load: () => Promise<M>, name: K) {
  return lazy(() => load().then((m) => ({ default: m[name] as ComponentType })));
}

const SignUp = lazyNamed(() => import("@/pages/auth/SignUp"), "SignUp");
const Invite = lazyNamed(() => import("@/pages/auth/Invite"), "Invite");
const Home = lazyNamed(() => import("@/pages/home/Home"), "Home");
const ProjectLayout = lazyNamed(() => import("@/pages/project/ProjectLayout"), "ProjectLayout");
const MyTasks = lazyNamed(() => import("@/pages/my/MyTasks"), "MyTasks");
const MyEvents = lazyNamed(() => import("@/pages/my/MyEvents"), "MyEvents");
const MyBookmarks = lazyNamed(() => import("@/pages/my/MyBookmarks"), "MyBookmarks");
const MyActivity = lazyNamed(() => import("@/pages/my/MyActivity"), "MyActivity");
const Notifications = lazyNamed(() => import("@/pages/Notifications"), "Notifications");
const Search = lazyNamed(() => import("@/pages/Search"), "Search");
const Placeholder = lazy(() => import("@/pages/Placeholder").then((m) => ({ default: () => <m.Placeholder title="Page not found" owner="There's nothing at this address." /> })));

export function App() {
  return (
    <Suspense fallback={<Loading className="pt-20" />}>
      <Routes>
        <Route path="/sign-in" element={<SignIn />} />
        <Route path="/sign-up" element={<SignUp />} />
        <Route path="/invite/:token" element={<Invite />} />
        <Route element={<AppShell />}>
          <Route index element={<Home />} />
          <Route path="projects/:projectKey/*" element={<ProjectLayout />} />
          <Route path="my/tasks" element={<MyTasks />} />
          <Route path="my/events" element={<MyEvents />} />
          <Route path="my/bookmarks" element={<MyBookmarks />} />
          <Route path="my/activity" element={<MyActivity />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="search" element={<Search />} />
          <Route path="*" element={<Placeholder />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
