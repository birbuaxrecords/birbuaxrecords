"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import {
  changeOwnPasswordAction,
  createUserAction,
  deleteUserAction,
  resetUserPasswordAction,
  updateUserDetailsAction,
  updateUserRoleAction,
} from "@/app/admin/actions";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { Field, FormMessage } from "@/components/admin/Field";
import { Spinner } from "@/components/admin/Spinner";
import {
  buttonClass,
  inputClass,
  primaryButtonClass,
} from "@/components/admin/ui";
import {
  ADMIN_ROLES,
  BUILTIN_OWNER_ID,
  BUILTIN_OWNER_LOGIN,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  type AdminRole,
  type AdminUser,
  type FormActionState,
} from "@/lib/admin-types";

const roleHelp: Record<AdminRole, string> = {
  owner: "Owner: full access, including managing users.",
  editor: "Editor: reviews and manages demos and messages only.",
};

const passwordHint = `At least ${PASSWORD_MIN_LENGTH} characters.`;

function fieldErrors(state: FormActionState) {
  return state && !state.ok ? state.fieldErrors : undefined;
}

function RoleSelect({
  id,
  value,
  onChange,
  disabled,
}: {
  id: string;
  value: AdminRole;
  onChange?: (r: AdminRole) => void;
  disabled?: boolean;
}) {
  return (
    <select
      id={id}
      name="role"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange?.(e.target.value as AdminRole)}
      className={`${inputClass} capitalize`}
    >
      {ADMIN_ROLES.map((r) => (
        <option key={r} value={r}>
          {r[0].toUpperCase() + r.slice(1)}
        </option>
      ))}
    </select>
  );
}

export function CreateUserForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AdminRole>("editor");
  const [state, formAction, pending] = useActionState<
    FormActionState,
    FormData
  >(async (prev, formData) => {
    const result = await createUserAction(prev, formData);
    if (result?.ok) {
      setName("");
      setEmail("");
      setRole("editor");
      router.refresh();
    }
    return result;
  }, null);
  const fe = fieldErrors(state);

  return (
    <form action={formAction} className="grid gap-5 sm:grid-cols-2">
      <Field
        id="name"
        label="Name"
        required
        autoComplete="off"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={fe?.name}
      />
      <Field
        id="email"
        label="Email"
        type="email"
        required
        autoComplete="off"
        autoCapitalize="none"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        hint="They sign in with this address."
        error={fe?.email}
      />
      <div>
        <label htmlFor="role" className="mb-1.5 block text-sm font-medium">
          Role
        </label>
        <RoleSelect id="role" value={role} onChange={setRole} />
        <p className="mt-1.5 text-xs text-ink-muted">{roleHelp[role]}</p>
        {fe?.role ? (
          <p className="mt-1.5 text-sm text-red-200">{fe.role}</p>
        ) : null}
      </div>
      <Field
        id="password"
        label="Temporary password"
        type="password"
        required
        minLength={PASSWORD_MIN_LENGTH}
        maxLength={PASSWORD_MAX_LENGTH}
        autoComplete="new-password"
        hint={`${passwordHint} Share it with them privately; they can change it under Account.`}
        error={fe?.password}
      />
      <div className="space-y-4 sm:col-span-2">
        <FormMessage state={state} />
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? <Spinner /> : null}
          {pending ? "Adding user" : "Add user"}
        </button>
      </div>
    </form>
  );
}

function RoleControl({ user }: { user: AdminUser }) {
  const router = useRouter();
  const [role, setRole] = useState<AdminRole>(user.role);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const dirty = role !== user.role;

  const save = () => {
    setMsg(null);
    startTransition(async () => {
      try {
        const r = await updateUserRoleAction(user.id, role);
        if (r.ok) {
          setMsg({ ok: true, text: "Role updated." });
          router.refresh();
        } else setMsg({ ok: false, text: r.error });
      } catch {
        setMsg({ ok: false, text: "Could not update the role. Try again." });
      }
    });
  };

  return (
    <div>
      <label
        htmlFor={`role-${user.id}`}
        className="mb-1.5 block text-sm font-medium"
      >
        Role
      </label>
      <div className="flex gap-2">
        <div className="w-36">
          <RoleSelect id={`role-${user.id}`} value={role} onChange={setRole} />
        </div>
        <button
          type="button"
          onClick={save}
          disabled={!dirty || pending}
          className={buttonClass}
        >
          {pending ? <Spinner /> : null}
          Save role
        </button>
      </div>
      <p
        role={msg && !msg.ok ? "alert" : "status"}
        className={`mt-2 text-sm ${msg?.ok ? "text-emerald-200" : "text-red-200"}`}
      >
        {msg?.text}
      </p>
    </div>
  );
}

function ResetPassword({ user }: { user: AdminUser }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<
    FormActionState,
    FormData
  >(async (prev, formData) => {
    const result = await resetUserPasswordAction(prev, formData);
    if (result?.ok) setOpen(false);
    return result;
  }, null);
  const fe = fieldErrors(state);
  const fid = `reset-${user.id}`;

  return (
    <div>
      {open ? (
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="id" value={user.id} />
          <Field
            id={fid}
            name="password"
            label="New password"
            type="password"
            required
            minLength={PASSWORD_MIN_LENGTH}
            maxLength={PASSWORD_MAX_LENGTH}
            autoComplete="new-password"
            hint={passwordHint}
            error={fe?.password}
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={pending}
              className={primaryButtonClass}
            >
              {pending ? <Spinner /> : null}
              {pending ? "Saving" : "Set password"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setOpen(false)}
              className={buttonClass}
            >
              Cancel
            </button>
          </div>
          {state && !state.ok ? <FormMessage state={state} /> : null}
        </form>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={buttonClass}
          >
            Reset password
          </button>
          <FormMessage state={state?.ok ? state : null} />
        </>
      )}
    </div>
  );
}

export function EditDetailsForm({
  id,
  name,
  email,
  builtin,
}: {
  id: string;
  name: string;
  email: string;
  builtin?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<
    FormActionState,
    FormData
  >(async (prev, formData) => {
    const result = await updateUserDetailsAction(prev, formData);
    if (result?.ok) {
      setOpen(false);
      router.refresh();
    }
    return result;
  }, null);
  const fe = fieldErrors(state);
  const fid = `details-${id}`;

  if (!open) {
    return (
      <div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={buttonClass}
        >
          Edit details
        </button>
        <FormMessage state={state?.ok ? state : null} />
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3 sm:col-span-2">
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id={`${fid}-name`}
          name="name"
          label="Name"
          required
          defaultValue={name}
          autoComplete="off"
          error={fe?.name}
        />
        <Field
          id={`${fid}-email`}
          name="email"
          label="Email"
          type="email"
          required={!builtin}
          defaultValue={email}
          autoComplete="off"
          autoCapitalize="none"
          hint={
            builtin
              ? "Optional. You can always sign in with admin."
              : "They sign in with this address."
          }
          error={fe?.email}
        />
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? <Spinner /> : null}
          {pending ? "Saving" : "Save details"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setOpen(false)}
          className={buttonClass}
        >
          Cancel
        </button>
      </div>
      {state && !state.ok ? <FormMessage state={state} /> : null}
    </form>
  );
}

export function UserActions({
  user,
  isSelf,
}: {
  user: AdminUser;
  isSelf: boolean;
}) {
  if (user.builtin) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
          {isSelf ? (
            <EditDetailsForm
              id={BUILTIN_OWNER_ID}
              name={user.name}
              email={user.email === BUILTIN_OWNER_LOGIN ? "" : user.email}
              builtin
            />
          ) : null}
          {isSelf ? (
            <Link
              href="/admin/account"
              className="inline-flex min-h-10 items-center text-sm underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Change password
            </Link>
          ) : null}
        </div>
        <p className="text-sm leading-relaxed text-ink-muted">
          The main owner account cannot be deleted.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <EditDetailsForm id={user.id} name={user.name} email={user.email} />
      </div>
      {isSelf ? (
        <p className="text-sm leading-relaxed text-ink-muted">
          You cannot change your own role or delete your own account. Ask
          another owner, or change your password under Account.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <RoleControl user={user} />
          <ResetPassword user={user} />
        </div>
      )}
      {isSelf ? null : (
        <ConfirmDelete
          action={() => deleteUserAction(user.id)}
          label="Delete user"
          warning={`This permanently removes ${user.name}. They can no longer sign in.`}
          failure="Could not delete this user. Try again."
        />
      )}
    </div>
  );
}

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState<
    FormActionState,
    FormData
  >(changeOwnPasswordAction, null);
  const fe = fieldErrors(state);
  return (
    <form action={formAction} className="max-w-md space-y-5">
      <Field
        id="current"
        label="Current password"
        type="password"
        required
        autoComplete="current-password"
        error={fe?.current}
      />
      <Field
        id="next"
        label="New password"
        type="password"
        required
        minLength={PASSWORD_MIN_LENGTH}
        maxLength={PASSWORD_MAX_LENGTH}
        autoComplete="new-password"
        hint={passwordHint}
        error={fe?.next}
      />
      <Field
        id="confirm"
        label="Confirm new password"
        type="password"
        required
        autoComplete="new-password"
        error={fe?.confirm}
      />
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? <Spinner /> : null}
        {pending ? "Saving" : "Change password"}
      </button>
    </form>
  );
}
