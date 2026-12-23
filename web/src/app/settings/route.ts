// Old bookmarks, including the tab names that predate S-426. Redirect
// before rendering the authenticated shell and preserve unrelated filters.
const destinations = new Map([
  ["users", "/users"],
  ["access", "/users"],
  ["resources", "/resources"],
  ["templates", "/templates"],
  ["permissions", "/permissions"],
  ["grant-requests", "/permissions"],
  ["standing-grants", "/permissions"],
  ["notifications", "/preferences"],
  ["organization", "/platform-settings"],
  ["prompt", "/platform-settings"],
  ["platform", "/platform-settings"],
  ["diagnostics", "/platform-settings"],
  ["dead-letters", "/platform-settings"],
]);

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tab = searchParams.get("tab") ?? "";
  // Both the providers and ai-models tabs used to be the default.
  const path = destinations.get(tab) ?? "/ai-models";
  searchParams.delete("tab");
  if (path === "/platform-settings") {
    const section = tab === "dead-letters" ? "diagnostics" : tab;
    searchParams.set("tab", section === "prompt" ? "organization" : section);
  }
  const query = searchParams.toString();
  return new Response(null, {
    status: 307,
    headers: { Location: query ? `${path}?${query}` : path },
  });
}
