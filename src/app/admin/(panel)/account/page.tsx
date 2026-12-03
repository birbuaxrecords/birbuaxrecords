import { Suspense } from "react";
import { BlockSkeleton, PageHeader } from "@/components/admin/parts";
import { ChangePasswordForm } from "@/components/admin/UserForms";
import { panelClass } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Account" description="Your profile and sign-in details." />
      <Suspense fallback={<BlockSkeleton />}>
        <Account />
      </Suspense>
    </>
  );
}

async function Account() {
  const user = await requireAdmin();
  return (
    <div className="max-w-2xl space-y-10">
      <section aria-labelledby="profile">
        <h2 id="profile" className="mb-4 text-xl font-semibold tracking-tight">
          Profile
        </h2>
        <dl className={`${panelClass} divide-y divide-white/10`}>
          <div className="grid gap-1 px-5 py-4 sm:grid-cols-[8rem_1fr]">
            <dt className="text-sm text-ink-muted">Name</dt>
            <dd className="break-words">{user.name}</dd>
          </div>
          <div className="grid gap-1 px-5 py-4 sm:grid-cols-[8rem_1fr]">
            <dt className="text-sm text-ink-muted">
              {user.builtin ? "Sign-in name" : "Email"}
            </dt>
            <dd className="break-all">{user.builtin ? "admin" : user.email}</dd>
          </div>
          <div className="grid gap-1 px-5 py-4 sm:grid-cols-[8rem_1fr]">
            <dt className="text-sm text-ink-muted">Role</dt>
            <dd className="capitalize">{user.role}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="password">
        <h2 id="password" className="mb-4 text-xl font-semibold tracking-tight">
          Password
        </h2>
        {user.builtin ? (
          <p className={`${panelClass} p-5 text-sm leading-relaxed text-ink-muted`}>
            This is the built-in owner account. Its password is managed in
            Vercel, in the project environment variables, not here. Change it
            there and redeploy.
          </p>
        ) : (
          <ChangePasswordForm />
        )}
      </section>
    </div>
  );
}
