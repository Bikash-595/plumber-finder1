import { splitPrice } from "../serviceVisuals";

/** "From $89 /hr", or the provider's own wording ("Free quote") when the price isn't a number. */
export default function PriceTag({ price }: { price?: string }) {
  const parsed = splitPrice(price);
  if (!parsed) return <span className="truncate text-xs font-extrabold text-[#0b1f3b]">{price || "Free quote"}</span>;
  return (
    <span className="flex min-w-0 items-baseline gap-1 text-[#0b1f3b]">
      {parsed.prefix && <span className="text-[10px] font-bold uppercase tracking-wide text-gray-500">From</span>}
      <span className="text-base font-black tabular-nums leading-none">${parsed.amount.toLocaleString("en-US")}</span>
      {parsed.suffix && <span className="truncate text-[11px] font-semibold text-gray-500">{parsed.suffix}</span>}
    </span>
  );
}
