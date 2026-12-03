import { Suspense } from "react";
import { BlockSkeleton, PageHeader } from "@/components/admin/parts";
import { ChangePasswordForm, EditDetailsForm } from "@/components/admin/UserForms";
import { panelClass } from "@/components/admin/ui";
import { BUILTIN_OWNER_LOGIN } from "@/lib/admin-types";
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
  const hasEmail = !!user.email && user.email !== BUILTIN_OWNER_LOGIN;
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
              {user.builtin ? "Sign-in" : "Email"}
            </dt>
            <dd className="break-words">
              {user.builtin
                ? hasEmail
                  ? `You can sign in with admin or ${user.email}`
                  : "You can sign in with admin"
                : user.email}
            </dd>
          </div>
          <div className="grid gap-1 px-5 py-4 sm:grid-cols-[8rem_1fr]">
            <dt className="text-sm text-ink-muted">Role</dt>
            <dd className="capitalize">{user.role}</dd>
          </div>
        </dl>
      </section>

      {user.role === "owner" ? (
        <section aria-labelledby="details">
          <h2 id="details" className="mb-4 text-xl font-semibold tracking-tight">
            Edit details
          </h2>
          <div className="grid">
            <EditDetailsForm
              id={user.id}
              name={user.name}
              email={hasEmail || !user.builtin ? user.email : ""}
              builtin={user.builtin}
            />
          </div>
        </section>
      ) : null}

      <section aria-labelledby="password">
        <h2 id="password" className="mb-4 text-xl font-semibold tracking-tight">
          Password
        </h2>
        {user.builtin ? (
          <p className="mb-4 text-sm leading-relaxed text-ink-muted">
            After you set a password here, the old password stops working.
          </p>
        ) : null}
        <ChangePasswordForm />
      </section>
    </div>
  );
}
