import { getRedirectUrl, unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";
import { GET } from "./route";

describe("Settings bookmarks", () => {
  it.each([
    ["", "/ai-models"],
    ["?tab=providers", "/ai-models"],
    ["?tab=ai-models", "/ai-models"],
    ["?tab=unknown", "/ai-models"],
    ["?tab=resources", "/resources"],
    ["?tab=templates", "/templates"],
    ["?tab=notifications", "/preferences"],
    ["?tab=permissions", "/permissions"],
    ["?tab=grant-requests", "/permissions"],
    ["?tab=standing-grants", "/permissions"],
    ["?tab=users", "/users"],
    ["?tab=access&filter=A&filter=B", "/users?filter=A&filter=B"],
    ["?tab=prompt", "/platform-settings?tab=organization"],
    ["?tab=organization", "/platform-settings?tab=organization"],
    ["?tab=platform", "/platform-settings?tab=platform"],
    ["?tab=diagnostics", "/platform-settings?tab=diagnostics"],
    ["?tab=dead-letters", "/platform-settings?tab=diagnostics"],
  ])("redirects /settings%s to %s", (query, expected) => {
    const response = GET(new Request(`https://example.org/settings${query}`));
    expect(response.status).toBe(307);
    expect(response.headers.get("Location")).toBe(expected);
  });

  it.each(["", "/tools", "/tools/exec", "/mcp/m1", "/git"])("keeps the resource path %s", async (path) => {
    const response = await unstable_getResponseFromNextConfig({
      url: `https://example.org/settings/resources${path}`,
      nextConfig,
    });
    expect(response.status).toBe(307);
    expect(getRedirectUrl(response)).toBe(`https://example.org/resources${path}`);
  });
});
