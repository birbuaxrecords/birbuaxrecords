import { Suspense } from "react";
import {
  BlockSkeleton,
  ErrorNote,
  PageHeader,
} from "@/components/admin/parts";
import { CreateUserForm, UserActions } from "@/components/admin/UserForms";
import { formatDate, panelClass } from "@/components/admin/ui";
import { BUILTIN_OWNER_LOGIN } from "@/lib/admin-types";
import { requireOwner } from "@/lib/auth";
import { listUsers } from "@/lib/users";

export const metadata = { title: "Users" };

export default function UsersPage() {
  return (
    <>
      <PageHeader
        title="Users"
        description="People who can sign in to this admin. Owners manage users; editors review demos and messages."
      />
      <Suspense fallback={<BlockSkeleton />}>
        <Users />
      </Suspense>
    </>
  );
}

async function Users() {
  const me = await requireOwner();
  let users;
  try {
    users = await listUsers();
  } catch {
    return (
      <ErrorNote>Could not load users. Refresh the page to try again.</ErrorNote>
    );
  }

  return (
    <div className="space-y-12">
      <section aria-labelledby="all-users">
        <h2 id="all-users" className="mb-4 text-xl font-semibold tracking-tight">
          All users
          <span className="ml-2 text-base font-normal text-ink-muted">
            {users.length}
          </span>
        </h2>
        <ul className="space-y-3">
          {users.map((u) => {
            const isSelf = u.id === me.id;
            return (
              <li key={u.id} className={panelClass}>
                <div className="grid gap-x-6 gap-y-2 p-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.6fr)_6rem_11rem]">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      <span className="break-words">{u.name}</span>
                      {u.builtin ? (
                        <span className="rounded-full border border-white/30 px-2 py-0.5 text-xs font-semibold">
                          Built-in
                        </span>
                      ) : null}
                      {isSelf ? (
                        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-black">
                          You
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <p className="min-w-0 break-all text-sm text-ink-muted">
                    <span className="sr-only">Email: </span>
                    {!u.email || u.email === BUILTIN_OWNER_LOGIN
                      ? "Sign in with admin"
                      : u.email}
                  </p>
                  <p className="text-sm capitalize">
                    <span className="sr-only">Role: </span>
                    {u.role}
                  </p>
                  <p className="text-sm text-ink-muted">
                    <span className="sr-only">Last sign-in: </span>
                    {u.lastLoginAt ? (
                      <time dateTime={u.lastLoginAt}>
                        {formatDate(u.lastLoginAt)}
                      </time>
                    ) : (
                      "Never signed in"
                    )}
                  </p>
                </div>
                <div className="border-t border-white/10 p-5">
                  <UserActions user={u} isSelf={isSelf} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="add-user" className={`${panelClass} p-5 sm:p-6`}>
        <h2 id="add-user" className="text-xl font-semibold tracking-tight">
          Add a user
        </h2>
        <p className="mb-6 mt-1 text-sm text-ink-muted">
          Create the account here and give them the password yourself.
        </p>
        <CreateUserForm />
      </section>
    </div>
  );
}
