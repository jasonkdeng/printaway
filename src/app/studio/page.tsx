import { StudioConfigurator } from "@/features/studio/ui/studio-configurator";
import { getStudioServerConfiguration } from "@/server/config/studio";

import styles from "./studio.module.css";

export const metadata = { title: "Studio" };

export default function StudioPage() {
  const studio = getStudioServerConfiguration();
  const submissionMessage = studio.submissionEnabled
    ? "Build a clear request in six focused steps. Material, fit, timing, and cost require manual review. Your request can be submitted for manual review."
    : "Build a clear request in six focused steps. Material, fit, timing, and cost require manual review. Use the email option at review to request a quote.";
  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <p className={styles.label}>{"// Studio / Custom print"}</p>
        <h1 className="pa-page-title">Configure a print with control.</h1>
        <p>{submissionMessage}</p>
      </header>
      {!studio.submissionEnabled && <p className="my-4">Private uploads are offline. <a className="underline" href="mailto:printawayinquiries@gmail.com?subject=Custom%20print">Email a project description</a> or complete the steps below. Keep confidential files out of email.</p>}
      <StudioConfigurator capabilities={studio.capabilities} submissionEnabled={studio.submissionEnabled} />
    </section>
  );
}
