import { FaSearch } from "react-icons/fa";

/** A plain search box for the top bar (laptops and up). */
export default function SearchField({ placeholder }: { placeholder: string }) {
  return (
    <label className="group relative hidden min-w-[240px] max-w-md flex-1 md:block">
      <span className="sr-only">Search</span>
      <FaSearch aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400 transition group-focus-within:text-black" />
      <input type="search" placeholder={placeholder}
        className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 hover:border-gray-300 focus:border-[#FFD60A] focus:bg-white focus:ring-4 focus:ring-[#FFD60A]/25" />
    </label>
  );
}
