// Resource categories for the /resources route tree.
export type ResourceCategory = {
  readonly key: string;
  readonly label: string;
  readonly description: string;
};

// RESOURCE_CATEGORIES is the canonical ordering shown on the
// /resources index (mirrors the old Settings tab order).
export const RESOURCE_CATEGORIES: readonly ResourceCategory[] = [
  { key: "skills", label: "Skills", description: "Reusable capabilities agents can install." },
  { key: "tools", label: "Tools", description: "Built-in and registered tools — pick a tool to configure it." },
  { key: "apis", label: "APIs", description: "External API resources agents may be granted." },
  { key: "git", label: "Git repos", description: "BYO git hosts with repo-scoped, credential-governed access." },
  { key: "ssh", label: "SSH hosts", description: "BYO ssh hosts — governed diagnostics via the terminal-service." },
  { key: "mcp", label: "MCP servers", description: "Registered MCP servers — enumerate and approve their tools before agents can call them." },
  { key: "knowledge-bases", label: "Knowledge bases", description: "Curated knowledge agents can search." },
  { key: "project-workspaces", label: "Project workspaces", description: "Workspace resources scoped to projects." },
];

export function findResourceCategory(key: string | undefined): ResourceCategory | undefined {
  if (!key) return undefined;
  return RESOURCE_CATEGORIES.find((c) => c.key === key);
}

// resourceCategoryHref is the real route for a category page.
export function resourceCategoryHref(key: string): string {
  return `/resources/${encodeURIComponent(key)}`;
}
