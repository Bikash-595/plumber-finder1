import StatePage from "@/components/states/StatePage";
import DirectorySeed from "@/components/find/DirectorySeed";
import { prefetchDirectory } from "@/components/find/prefetchDirectory";

export const dynamic = "force-dynamic";

// The directory comes with the page (no skeletons while the browser downloads it).
export default async function Page({ params, searchParams }: { params: Promise<{ state: string }>; searchParams: Promise<{ city?: string }> }) {
  return <DirectorySeed plumbers={await prefetchDirectory()}><StatePage params={params} searchParams={searchParams} /></DirectorySeed>;
}
