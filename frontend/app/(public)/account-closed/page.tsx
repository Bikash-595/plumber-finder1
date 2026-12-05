import type { Metadata } from "next";
import Link from "next/link";
import { FaCheckCircle, FaPauseCircle } from "react-icons/fa";

export const metadata: Metadata = { title: "Account closed", robots: { index: false } };

type Props = { searchParams: Promise<{ kind?: string; until?: string }> };

/** Shown after an account is deactivated (with the date it will be deleted) or deleted permanently. */
export default async function AccountClosedPage({ searchParams }: Props) {
  const { kind, until } = await searchParams;
  const deactivated = kind === "deactivated";
  const date = until && !Number.isNaN(Date.parse(until)) ? new Date(until).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : null;
  return (
    <main className="flex min-h-[60vh] items-center justify-center bg-[#f6f8fb] px-4 py-16">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-100">
        <span className={`mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full ${deactivated ? "bg-amber-100 text-amber-600" : "bg-green-100 text-green-600"}`}>
          {deactivated ? <FaPauseCircle className="h-7 w-7" /> : <FaCheckCircle className="h-7 w-7" />}
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-gray-900">{deactivated ? "Your account is deactivated" : "Your account has been deleted"}</h1>
        <p className="mt-2 text-sm text-gray-600">
          {deactivated
            ? <>Changed your mind? Just sign in{date ? <> before <strong>{date}</strong></> : " within 30 days"} and everything comes back as it was. After that, the account is deleted permanently.</>
            : "Your account and its data have been removed. Thank you for using Plumber Finder."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {deactivated && <Link href="/login" className="rounded-full border border-gray-300 bg-white px-5 py-2 text-sm font-semibold text-black hover:border-[#FFD60A] hover:bg-[#FFD60A]">Sign in again</Link>}
          <Link href="/" className="rounded-full border border-gray-300 px-5 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50">Go to home page</Link>
        </div>
      </div>
    </main>
  );
}
