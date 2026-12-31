import { ProductMedia } from "@/features/shop/ui/product-media";
import { initialCatalogProducts } from "@/features/shop/domain/initial-catalog";
import Link from "next/link";
import { notFound } from "next/navigation";

import { listCatalogWithAuthoritativeInventory } from "@/features/shop/server/catalog-with-inventory";
import { PurchasePanel } from "@/features/shop/ui/purchase-panel";
import { formatMoney } from "@/lib/currency/money";

import styles from "../shop.module.css";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = initialCatalogProducts.find((p) => p.slug === slug);
  if (!item) return {};
  return { title: item.name, description: item.summary, openGraph: {
    title: item.name + " | Printaway", description: item.summary,
    images: [{ url: "/images/" + item.slug + ".webp", width: 1200, height: 1000, alt: item.name }]
  }};
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = (await listCatalogWithAuthoritativeInventory(slug)).find((item) => item.slug === slug);

  if (!product) {
    notFound();
  }

  return (
    <article className={styles.detail}>
      <Link className={styles.back} href="/shop">Back to Shop</Link>
      <div className={styles.detailMedia}><ProductMedia slug={slug} name={product.name} /></div>
      <div className={styles.detailContent}>
        <p className={styles.label}>{"// Shop / Object"}</p>
        <h1>{product.name}</h1>
        <p className={styles.detailNote}>{product.summary}</p>
        <dl className={styles.specifications}>
          <div><dt>Material</dt><dd><Link aria-label={`Read ${product.material} material limits`} href={`/materials#${product.material.toLowerCase()}`}>{product.material}</Link></dd></div>
          <div><dt>Dimensions</dt><dd>{product.dimensionsMm.length} × {product.dimensionsMm.width} × {product.dimensionsMm.height} mm</dd></div>
          <div><dt>Base price</dt><dd>{formatMoney(product.basePrice)}</dd></div>
          <div><dt>Colours</dt><dd>Black, white, grey</dd></div>
          <div><dt>Print Finish</dt><dd>{product.finishOptions.map((option) => option.surcharge.amountMinor ? `${option.name} +${formatMoney(option.surcharge)}` : `Default included`).join(" · ")}</dd></div>
          <div><dt>Availability</dt><dd>{product.availability.label}</dd></div>
        </dl>
        {product.material === "ABS" && <p className={styles.detailNote}>Glossy is available by inquiry only. Choose the default finish for online orders.</p>}
        {product.availability.kind === "in_stock" ? (
          <PurchasePanel
            colours={product.colours.filter(colour => (product.stockByColour?.[colour] ?? 0) > 0)}
            stockByColour={product.stockByColour}
            finishOptions={product.finishOptions}
            maximumQuantity={product.availability.quantity}
            name={product.name}
            productId={product.id}
            basePrice={product.basePrice}
          />
        ) : <p className={styles.detailNote}>{product.availability.label === "Sold out" ? "Sold out." : "Email us to confirm stock before ordering."}</p>}
        <p className={styles.detailNote}><a className="underline" href={`mailto:printawayinquiries@gmail.com?subject=${encodeURIComponent(product.name + " availability")}`}>Ask about other colours, availability or a custom size</a></p>
        <section aria-labelledby="limitations-heading" className={styles.limitations}>
          <h2 id="limitations-heading">Limitations</h2>
          <ul>
            {product.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}
          </ul>
        </section>
      </div>
    </article>
  );
}
