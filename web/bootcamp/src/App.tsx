// The router. Tools mount their own routes from src/tools/registry.ts (inside ProjectLayout);
// personal pages live in src/pages/my/. Add a top-level route here only for a new screen.
import { Route, Routes } from "react-router";
import { AppShell } from "@/shell/AppShell";
import { SignIn } from "@/pages/auth/SignIn";
import { SignUp } from "@/pages/auth/SignUp";
import { Invite } from "@/pages/auth/Invite";
import { Home } from "@/pages/home/Home";
import { ProjectLayout } from "@/pages/project/ProjectLayout";
import { MyTasks } from "@/pages/my/MyTasks";
import { MyEvents } from "@/pages/my/MyEvents";
import { MyBookmarks } from "@/pages/my/MyBookmarks";
import { MyActivity } from "@/pages/my/MyActivity";
import { Notifications } from "@/pages/Notifications";
import { Search } from "@/pages/Search";
import { Placeholder } from "@/pages/Placeholder";

export function App() {
  return (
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
        <Route path="*" element={<Placeholder title="Page not found" owner="There's nothing at this address." />} />
      </Route>
    </Routes>
  );
}
