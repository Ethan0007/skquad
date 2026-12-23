"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AdminPage } from "../../components/AdminPage";
import { DiagnosticsPanel } from "../../components/DiagnosticsPanel";
import { Loading } from "../../components/Loading";
import { PlatformSettingsTab } from "../../components/PlatformSettingsTab";
import { OrganizationPromptTab } from "../../components/PromptSettingsTab";

const sections = [
  { key: "organization", label: "Organization", Panel: OrganizationPromptTab },
  { key: "platform", label: "Platform", Panel: PlatformSettingsTab },
  { key: "diagnostics", label: "Diagnostics", Panel: DiagnosticsPanel },
];

function PlatformSections() {
  const router = useRouter();
  const tab = useSearchParams().get("tab");
  const { key, Panel } = sections.find((section) => section.key === tab) ?? sections[0];
  return (
    <>
      <nav className="tabs" aria-label="Platform settings">
        {sections.map((section) => (
          <button
            key={section.key}
            type="button"
            className={section.key === key ? "active" : ""}
            aria-current={section.key === key ? "page" : undefined}
            onClick={() => router.push(`/platform-settings?tab=${section.key}`)}
          >
            {section.label}
          </button>
        ))}
      </nav>
      <Panel />
    </>
  );
}

export default function PlatformSettingsPage() {
  return (
    <AdminPage title="Platform settings">
      <Suspense fallback={<Loading block />}>
        <PlatformSections />
      </Suspense>
    </AdminPage>
  );
}
