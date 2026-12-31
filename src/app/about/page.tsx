import Link from "next/link";

export const metadata = { title: "About Printaway", description: "How we make small-batch objects and review custom 3D prints in Ontario." };

const questions = [
  ["Can I get a quote without a CAD model?", "Yes. Describe what the part should do, what it needs to fit and its approximate dimensions in millimetres. Include the quantity and where you plan to use it."],
  ["Which files can I use?", "Studio accepts STL, STEP, 3MF, SLDPRT, SLDASM and PNG references up to 10 MB each when private uploads are available. For an assembly, a single STEP export helps keep parts together."],
  ["Which material should I choose?", "PLA suits indoor desk accessories like our tray. We use ABS for the folding hanger. Tell us about heat, movement or loads when requesting a custom part so we can review the application."],
  ["When will my order arrive?", "Shop delivery is expected within seven calendar days of payment. We coordinate pickup separately. For custom work, we review timing with your request."],
  ["Can I collect a print?", "Yes. Choose Waterloo, Markham or Toronto at checkout. See shipping and pickup for the meeting points and eligible delivery areas."],
];

export default function AboutPage() {
  return <article className="pa-page-shell">
    <header className="pa-page-intro">
      <p className="font-mono text-sm uppercase tracking-widest text-aluminum">Ontario / 3D printing</p>
      <h1 className="pa-page-title mt-3 text-bone">About Printaway</h1>
      <p>We design and print small runs of everyday objects. A tray that stacks, a hanger that folds and a riser with room underneath all start with a question about how a part should fit.</p>
    </header>
    <div className="mt-12 grid gap-12 md:grid-cols-2">
      <section className="space-y-5 leading-7 text-aluminum">
        <h2 className="text-3xl text-bone">From a sketch to a print</h2>
        <p>For a custom part, start with the space it needs to fit. Tell us which dimensions matter most. We review your reference, material, finish and quantity before quoting.</p>
        <p>For existing designs, the Shop shows the dimensions and limitations of each object. The renders show the design geometry. The finished surface will have visible print layers.</p>
        <div className="flex flex-wrap gap-5 text-bone underline underline-offset-4"><Link href="/studio">Request a quote</Link><Link href="/shop">Explore the Shop</Link></div>
        <address className="not-italic">Questions about a print or order?<br /><a className="text-bone underline" href="mailto:printawayinquiries@gmail.com">printawayinquiries@gmail.com</a></address>
      </section>
      <section id="faq">
        <h2 className="mb-5 text-3xl text-bone">Frequently asked questions</h2>
        {questions.map(([q,a]) => <details className="border-t border-graphite py-4" key={q}>
          <summary className="cursor-pointer text-lg text-bone">{q}</summary><p className="mt-3 leading-7 text-aluminum">{a}</p>
        </details>)}
        <Link className="mt-5 inline-block text-bone underline" href="/policies/shipping">Shipping and pickup</Link>
      </section>
    </div>
  </article>;
}
