"use client";

import type { ReactNode } from "react";
import { useAuth } from "../lib/auth";
import { isPlatformAdmin } from "../lib/aimodels";

// Also guard direct links. Mounting an admin panel starts its API reads.
export function AdminPage({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  const { user } = useAuth();
  return (
    <>
      <h1 className="page-title">{title}</h1>
      {isPlatformAdmin(user?.role) ? children : <p className="notice">Only platform admins can open this page.</p>}
    </>
  );
}
