# Printaway release checks

Shop uses CAD previews with two stills and an optional on-demand GLB per design. R01 was authored with an external solid mesh script in millimetres. See the asset manifest for checksums. Prototype fit, load capacity and appearance still require approval.

- PLA uses the default finish. ABS can also use Glossy. The default maps to Standard internally. Confirm the Glossy modifier and surcharge on the ABS variation in Square. Check black, white and grey before fulfilling a line. Other colours require an inquiry.
- Keep production checkout disabled until the merchant, tax configuration, hosted redirect, webhook signature and fulfillment flow pass verification. PRODUCTION_TAX_CONFIRMED must only be true after that review. Missing inventory configuration is displayed as Check availability.
- Check paid shipping orders for addressReview in fulfillment_details before fulfillment. Missing or mismatched Canadian postal details require manual review. This is a recorded flag, not an automated shipping block.
- Studio email mode opens a draft to printawayinquiries@gmail.com with settings only. Private submission requires the existing server environment and validated capabilities. Set each build axis to 256 mm, allow Default for PLA and Default or Glossy for ABS. Verify storage and consent before enabling.
- PRINTAWAY_ALERT_URL and PRINTAWAY_ALERT_TOKEN configure an authenticated HTTPS relay. It receives kind, reference and to. Configure the relay to allow only printawayinquiries@gmail.com and deduplicate using Idempotency-Key. Check delivery for quote_submitted, order_paid and shipping_review. A failed alert is logged and does not reverse the order. Monitor orders independently.
- Verify SITE_URL, NEXTAUTH_URL, Square return URL and webhook URL for https://printaway.vercel.app. Keep sandbox and production data separate.
