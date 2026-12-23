"use client";

import { PermissionsPanel } from "../../components/PermissionsPanel";
import { isPlatformAdmin } from "../../lib/aimodels";
import { useAuth } from "../../lib/auth";

export default function PermissionsPage() {
  const { user } = useAuth();
  return <PermissionsPanel isAdmin={isPlatformAdmin(user?.role)} />;
}
