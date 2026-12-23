"use client";

import { AdminPage } from "../../components/AdminPage";
import { PromptTemplatesPanel } from "../../components/PromptTemplatesPanel";
import type { PromptTemplate } from "../../lib/promptTemplates";
import { useApi } from "../../lib/useApi";

function Templates() {
  const list = useApi<PromptTemplate[]>("/prompt-templates", 0);
  return (
    <PromptTemplatesPanel
      templates={list.data ?? []}
      loading={list.loading}
      onChanged={() => list.refresh()}
    />
  );
}

export default function TemplatesPage() {
  return (
    <AdminPage title="Templates">
      <Templates />
    </AdminPage>
  );
}
