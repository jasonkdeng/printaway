import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-graphite">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-3 py-5 font-mono text-sm text-aluminum sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-12">
        <p>Printaway</p>
        <nav aria-label="Information" className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
          {[
            ["/about", "About"], ["/about#faq", "FAQ"], ["/materials", "Materials"],
            ["/policies/shipping", "Shipping & pickup"], ["/policies/returns", "Refunds"],
            ["/policies/cancellation", "Cancellations"], ["/privacy-policy", "Privacy"],
            ["mailto:printawayinquiries@gmail.com", "Contact"]
          ].map(([href, label]) => <Link className="hover:text-bone hover:underline" key={href} href={href}>{label}</Link>)}
        </nav>
      </div>
    </footer>
  );
}
