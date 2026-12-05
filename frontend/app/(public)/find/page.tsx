import { Suspense } from "react";
import FindPlumberPageForUrl from "@/components/find/find-page/FindPlumberPageForUrl";
import DirectorySeed from "@/components/find/DirectorySeed";
import { prefetchDirectory } from "@/components/find/prefetchDirectory";

// The directory comes with the page (no skeletons while the browser downloads it).
export default async function FindPlumberPageWrapper() {
  return (
    <DirectorySeed plumbers={await prefetchDirectory()}>
      <Suspense>
        <FindPlumberPageForUrl />
      </Suspense>
    </DirectorySeed>
  );
}
