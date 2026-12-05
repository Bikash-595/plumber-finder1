import HomePage from "@/components/home/HomePage";
import DirectorySeed from "@/components/find/DirectorySeed";
import { prefetchDirectory } from "@/components/find/prefetchDirectory";

// The directory comes with the page (no skeletons while the browser downloads it).
export default async function Home() {
  return <DirectorySeed plumbers={await prefetchDirectory()}><HomePage /></DirectorySeed>;
}
