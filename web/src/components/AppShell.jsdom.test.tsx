// S-189: jsdom behaviour tests for AppShell (previously 0%). Covers:
// primary rail + active route, inbox badge, the flat Squads and Agents
// items (S-397), breadcrumbs, the mobile drawer toggle, and SquadTabs
// visibility per route.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { collapseKey } from "../lib/collapsible";

const env = vi.hoisted(() => ({
  pathname: "/dashboard",
  inboxUnread: 0,
  user: null as null | { id: string; name?: string; role?: string },
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={typeof href === "string" ? href : "#"} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    <span data-src={src} role="img" aria-label={alt ?? ""} />
  ),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => env.pathname,
}));

vi.mock("../lib/auth", () => ({
  useAuth: () => ({ user: env.user, logout: vi.fn(), token: "t", mode: "token" }),
}));

vi.mock("../lib/useAttention", () => ({
  useAttention: () => ({ inboxUnread: env.inboxUnread }),
}));

const DATA: Record<string, unknown> = {
  "/squads": [{ id: "sq1", name: "Alpha Squad", owner_id: "u1" }],
  "/squads?all=true": [
    { id: "sq1", name: "Alpha Squad", owner_id: "u2" },
    { id: "sq2", name: "Beta Squad", owner_id: "u3" },
  ],
  "/users": [
    { id: "u2", name: "Ada", email: "ada@example.com" },
    { id: "u3", email: "bob@example.com" },
  ],
  "/tasks/t9": { id: "t9", task_number: 42 },
  "/dashboard": {
    squads: [
      {
        id: "sq1",
        name: "Alpha Squad",
        agents: [
          { id: "ag1", name: "coder-1" },
          { id: "ag2", name: "review-2" },
        ],
      },
    ],
  },
  "/squads/sq1/agents": [{ id: "ag1", name: "coder-1" }],
};

vi.mock("../lib/useApi", () => ({
  useApi: (path: string) => ({
    data: path ? (DATA[path] ?? null) : null,
    loading: false,
    error: "",
    refresh: vi.fn(),
  }),
}));

vi.mock("./NotificationBell", () => ({
  NotificationBell: () => <div data-testid="bell" />,
}));
vi.mock("./ThemeToggle", () => ({
  ThemeToggle: () => <div data-testid="theme-toggle" />,
}));
vi.mock("./UserMenu", () => ({
  UserMenu: () => <div data-testid="user-menu" />,
}));

import { AppShell } from "./AppShell";

function smallScreen(mode: "phone" | "tablet") {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: mode === "phone" || query.includes("900px"),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.removeItem(collapseKey("sidebar"));
});

beforeEach(() => {
  env.pathname = "/dashboard";
  env.inboxUnread = 0;
  env.user = { id: "u1", name: "Ross" };
});

describe("AppShell primary rail", () => {
  it("renders brand + nav and marks the active route", () => {
    render(
      <AppShell>
        <p>page body</p>
      </AppShell>,
    );
    const dash = screen.getByRole("link", { name: /Dashboard/ });
    expect(dash).toHaveAttribute("href", "/dashboard");
    expect(dash.className).toContain("active");
    expect(screen.getByRole("link", { name: /Inbox/ }).className).not.toContain("active");
    expect(screen.getByText("page body")).toBeInTheDocument();
  });

  it("shows the unread inbox badge only when > 0", () => {
    const { unmount } = render(
      <AppShell>
        <p>x</p>
      </AppShell>,
    );
    expect(document.querySelector(".nav-badge")).toBeNull();
    unmount();
    env.inboxUnread = 4;
    render(
      <AppShell>
        <p>x</p>
      </AppShell>,
    );
    expect(document.querySelector(".nav-badge")).toHaveTextContent("4");
  });

  it("shows Squads and Agents as plain links with no child items (S-397)", () => {
    env.pathname = "/squads/sq1/board";
    render(
      <AppShell>
        <p>x</p>
      </AppShell>,
    );
    const rail = within(screen.getByRole("navigation", { name: "Primary navigation" }));
    const squads = rail.getByRole("link", { name: "Squads" });
    expect(squads).toHaveAttribute("href", "/squads");
    expect(squads.className).toContain("active");
    expect(rail.getByRole("link", { name: "Agents" })).toHaveAttribute("href", "/agents");
    expect(rail.queryByRole("link", { name: "Alpha Squad" })).not.toBeInTheDocument();
    expect(rail.queryByRole("link", { name: "coder-1" })).not.toBeInTheDocument();
    expect(rail.queryByRole("button", { name: /expand|collapse/i })).not.toBeInTheDocument();
  });

  it("marks Agents active on an agent page and Squads inactive (S-397)", () => {
    env.pathname = "/squads/sq1/agents/ag1";
    render(
      <AppShell>
        <p>x</p>
      </AppShell>,
    );
    const rail = within(screen.getByRole("navigation", { name: "Primary navigation" }));
    expect(rail.getByRole("link", { name: "Agents" }).className).toContain("active");
    expect(rail.getByRole("link", { name: "Squads" }).className).not.toContain("active");
  });

  it.each([
    { role: "member", admin: [] },
    { role: "platform_admin", admin: ["/users", "/templates", "/audit", "/platform-settings"] },
  ])("orders the groups and shows the permitted pages for $role", ({ role, admin }) => {
    env.user = { id: "u1", role };
    render(<AppShell>Dashboard</AppShell>);
    const rail = screen.getByRole("navigation", { name: "Primary navigation" });
    const links = Array.from(rail.querySelectorAll(".nav-item"), (a) => a.getAttribute("href"));
    expect(links).toEqual([
      "/dashboard", "/inbox", "/squads", "/agents",
      "/resources", "/ai-models", "/permissions", "/costs", ...admin, "/preferences",
    ]);
    expect(Array.from(rail.querySelectorAll(".rail-label"), (el) => el.textContent))
      .toEqual(admin.length ? ["Work", "Governance", "Admin"] : ["Work", "Governance"]);
  });

  it("remembers the icon-only rail and keeps its links available by name", async () => {
    const { unmount } = render(<AppShell>Dashboard</AppShell>);
    await userEvent.click(screen.getByRole("button", { name: "Collapse sidebar", expanded: true }));
    expect(localStorage.getItem(collapseKey("sidebar"))).toBe("0");
    unmount();
    env.pathname = "/resources/tools/exec";
    const { container } = render(<AppShell>Tool</AppShell>);
    expect(container.querySelector(".shell")).toHaveClass("rail-collapsed");
    const menu = within(screen.getByRole("navigation", { name: "Primary navigation" }));
    expect(menu.getByRole("link", { name: "Resources", current: "page" })).toHaveAttribute("href", "/resources");
    await userEvent.click(screen.getByRole("button", { name: "Expand sidebar", expanded: false }));
    expect(container.querySelector(".shell")).not.toHaveClass("rail-collapsed");
  });

  it("toggles the tablet drawer open and closed", async () => {
    smallScreen("tablet");
    render(
      <AppShell>
        <p>x</p>
      </AppShell>,
    );
    const btn = screen.getByRole("button", { name: "Open menu" });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(btn);
    expect(screen.getByRole("dialog", { name: "Navigation menu" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders breadcrumbs with the current page marked", () => {
    env.pathname = "/preferences";
    render(
      <AppShell>
        <p>x</p>
      </AppShell>,
    );
    const crumbNav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(crumbNav).toHaveTextContent("Preferences");
    expect(crumbNav.querySelector('[aria-current="page"]')).toHaveTextContent("Preferences");
  });

  it("shows SquadTabs on squad routes but not on agent detail routes", () => {
    env.pathname = "/squads/sq1/board";
    const { unmount } = render(
      <AppShell>
        <p>x</p>
      </AppShell>,
    );
    expect(screen.getByRole("navigation", { name: "Squad sections" })).toBeInTheDocument();
    unmount();
    env.pathname = "/squads/sq1/agents/ag1";
    render(
      <AppShell>
        <p>x</p>
      </AppShell>,
    );
    expect(screen.queryByRole("navigation", { name: "Squad sections" })).not.toBeInTheDocument();
  });

  it("links the owner's audit trail from the squad header without adding an Admin menu", () => {
    env.pathname = "/squads/sq1";
    const { rerender } = render(<AppShell>Overview</AppShell>);
    expect(screen.getByRole("link", { name: "Audit trail" })).toHaveAttribute("href", "/audit?squad_id=sq1");
    expect(screen.queryByText("Admin")).not.toBeInTheDocument();
    env.user = { id: "another-member", role: "member" };
    rerender(<AppShell>Overview</AppShell>);
    expect(screen.queryByRole("link", { name: "Audit trail" })).not.toBeInTheDocument();
  });

  it("as a platform admin resolves any squad's name in the breadcrumbs", () => {
    env.user = { id: "u1", name: "Ross", role: "platform_admin" };
    env.pathname = "/squads/sq2/board";
    render(
      <AppShell>
        <p>x</p>
      </AppShell>,
    );
    const crumbs = within(screen.getByRole("navigation", { name: "Breadcrumb" }));
    expect(crumbs.getByRole("link", { name: "Beta Squad" })).toHaveAttribute("href", "/squads/sq2");
  });

  it("closes the open drawer when the route changes", async () => {
    smallScreen("phone");
    const { rerender } = render(
      <AppShell>
        <p>x</p>
      </AppShell>,
    );
    await userEvent.click(screen.getByRole("button", { name: "More" }));
    expect(screen.getByRole("dialog", { name: "Navigation menu" })).toBeInTheDocument();
    env.pathname = "/preferences";
    rerender(
      <AppShell>
        <p>x</p>
      </AppShell>,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the T-<n> task ref in breadcrumbs on task routes", () => {
    env.pathname = "/squads/sq1/tasks/t9";
    render(
      <AppShell>
        <p>x</p>
      </AppShell>,
    );
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent("T-42");
  });
});

describe("AppShell phone navigation", () => {
  beforeEach(() => smallScreen("phone"));

  it("keeps the four primary links in order and marks the current route", () => {
    env.pathname = "/squads/sq1/agents/ag1";
    env.inboxUnread = 120;
    render(<AppShell>Agent</AppShell>);
    const bar = within(screen.getByRole("navigation", { name: "Primary navigation" }));
    expect(bar.getAllByRole("link").map((link) => link.textContent)).toEqual(["Home", "Inbox99+", "Squads", "Agents"]);
    expect(bar.getByRole("link", { name: "Inbox, 120 unread" })).toHaveAttribute("href", "/inbox");
    expect(bar.getByRole("link", { current: "page" })).toHaveAttribute("href", "/agents");
    expect(bar.getByRole("button", { name: "More" })).not.toHaveAttribute("aria-current");
    expect(screen.queryByTestId("theme-toggle")).not.toBeInTheDocument();
  });

  it.each(["member", "platform_admin"])("opens theme and role-specific links in More for %s", async (role) => {
    env.user = { id: "u1", role };
    env.pathname = "/ai-models";
    render(<AppShell>Models</AppShell>);
    const more = screen.getByRole("button", { name: "More", current: "location" });
    await userEvent.click(more);
    const drawer = within(screen.getByRole("dialog", { name: "Navigation menu" }));
    expect(drawer.getByTestId("theme-toggle")).toBeInTheDocument();
    expect(drawer.getByTestId("user-menu")).toBeInTheDocument();
    expect(drawer.getByRole("link", { current: "page" })).toHaveAttribute("href", "/ai-models");
    expect(drawer.getByRole("link", { name: "Preferences" })).toHaveAttribute("href", "/preferences");
    expect(drawer.queryByRole("link", { name: "Inbox" })).not.toBeInTheDocument();
    expect(!!drawer.queryByText("Admin")).toBe(role === "platform_admin");
    expect(!!drawer.queryByRole("link", { name: "Audit trail" })).toBe(role === "platform_admin");
    await userEvent.click(drawer.getByRole("button", { name: "Close menu" }));
    expect(more).toHaveAttribute("aria-expanded", "false");
  });
});
