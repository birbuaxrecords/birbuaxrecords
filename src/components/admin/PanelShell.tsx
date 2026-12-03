import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/auth";
import { getSubmissionCounts } from "@/lib/submissions";

/** Reads the session and counts at request time, so render it inside Suspense. */
export async function PanelShell({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const counts = await getSubmissionCounts().catch(() => null);
  return (
    <AdminShell
      user={{ name: user.name, email: user.email, role: user.role }}
      counts={
        counts
          ? {
              demoNew: counts.demo.new,
              contactNew: counts.contact.new,
              truncated: counts.truncated,
            }
          : null
      }
    >
      {children}
    </AdminShell>
  );
}
