import PartnersRail from "@/components/partners/PartnersRail";

/**
 * Partners surface: a desktop rail of partners and groups beside whichever
 * partner, group or wizard is open. Phones show the list on the index page.
 */
export default function PartnersLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex h-full min-h-0">
      <PartnersRail />
      <div className="h-full min-h-0 min-w-0 flex-1">{children}</div>
    </div>
  );
}
