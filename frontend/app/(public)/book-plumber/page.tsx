import { Suspense } from "react";
import BookPlumberPageContent from "@/components/booking/book-plumber-page/BookPlumberPageContent";
import BookingPageFallback from "@/components/booking/book-plumber-page/BookingPageFallback";
import DirectorySeed from "@/components/find/DirectorySeed";
import { prefetchDirectory } from "@/components/find/prefetchDirectory";

// The directory comes with the page (no skeletons while the browser downloads it).
export default async function BookPlumberPage() {
  return (
    <DirectorySeed plumbers={await prefetchDirectory()}>
      <Suspense fallback={<BookingPageFallback />}>
        <BookPlumberPageContent />
      </Suspense>
    </DirectorySeed>
  );
}
