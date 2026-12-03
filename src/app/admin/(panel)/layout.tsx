import { Suspense } from "react";
import { PanelShell } from "@/components/admin/PanelShell";
import { ShellSkeleton } from "@/components/admin/parts";

/** Signed-in admin frame: sidebar, mobile top bar and content area. */
export default function PanelLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <PanelShell>{children}</PanelShell>
    </Suspense>
  );
}
