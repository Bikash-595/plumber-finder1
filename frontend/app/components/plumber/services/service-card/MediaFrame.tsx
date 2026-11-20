/** The photo area: the same 4:3 shape on every card (the card's name link covers it, so it isn't a link itself). */
export default function MediaFrame({ children }: { children: React.ReactNode }) {
  return <div className="relative aspect-[4/3] overflow-hidden bg-[#0b1f3b]">{children}</div>;
}
