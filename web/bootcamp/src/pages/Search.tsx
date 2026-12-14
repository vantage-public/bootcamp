// /search?q=…  Placeholder: chunk 09 (search) owns this file and src/shell/JumpBox.tsx.
import { useSearchParams } from "react-router";
import { Placeholder } from "./Placeholder";

export function Search() {
  const [params] = useSearchParams();
  const q = params.get("q");
  return <Placeholder title={q ? `Search: ${q}` : "Search"} owner="Search across projects and items is coming soon." />;
}
