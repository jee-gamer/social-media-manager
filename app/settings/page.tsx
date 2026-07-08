import Link from "next/link";
import { PlugZap } from "lucide-react";
import { getPlatformCapabilities } from "@/lib/platforms/adapters";
import { platformLabels } from "@/lib/platforms/config";

export default async function SettingsPage() {
  const capabilities = await getPlatformCapabilities();

  return (
    <>
      <section className="page-header">
        <div>
          <h1>Platform Settings</h1>
          <p>All supported platforms stay visible. Missing credentials keep a platform disabled until configured.</p>
        </div>
      </section>

      <section className="grid">
        {capabilities.map((capability) => (
          <article className="card row" key={capability.platform}>
            <div>
              <h2 style={{ margin: "0 0 6px" }}>{platformLabels[capability.platform]}</h2>
              <p className="muted small" style={{ margin: 0 }}>
                {capability.disabledReason ??
                  (capability.connected ? "Connected and ready." : "Ready to connect.")}
              </p>
            </div>
            <div className="row">
              <span className={`status ${capability.canPublish ? "ok" : capability.configured ? "warn" : "bad"}`}>
                {capability.canPublish ? "Ready" : capability.configured ? "Not Connected" : "Not Configured"}
              </span>
              <Link
                aria-disabled={!capability.configured}
                className="button secondary"
                href={capability.configured ? `/api/platforms/${capability.platform}/connect` : "#"}
              >
                <PlugZap size={16} aria-hidden />
                Connect
              </Link>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}
