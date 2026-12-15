import { Link } from "react-router";
import { Wordmark } from "./Wordmark";
import { JumpBox } from "./JumpBox";
import { NotificationsButton } from "./NotificationsButton";

/** Wordmark on the left, the jump box in the middle, notifications on the right. */
export function TopBar() {
  return (
    <header className="sticky top-0 z-30 grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-3 bg-background/90 px-4 backdrop-blur">
      <Link to="/" className="justify-self-start" aria-label="Bootcamp home">
        <Wordmark />
      </Link>
      <JumpBox />
      <div className="justify-self-end">
        <NotificationsButton />
      </div>
    </header>
  );
}
