"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  LOGIN_FAILURE_MESSAGE,
  authenticate,
  createSession,
  dashboardProof,
  destroySession,
  getSessionUser,
  type OwnerProof,
} from "@/lib/auth";
import {
  BUILTIN_OWNER_ID,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  type FormActionState,
  type SessionUser,
} from "@/lib/admin-types";
import {
  deleteSubmission,
  isValidStatus,
  isValidSubmissionId,
  setSubmissionStatus,
} from "@/lib/submissions";
import { readOwnerState } from "@/lib/owner-profile";
import {
  createUser,
  deleteUser,
  isAdminRole,
  isValidUserId,
  recordLogin,
  setOwnerPassword,
  setUserPassword,
  updateUserDetails,
  updateUserRole,
  verifyOwnerPassword,
  verifyUserPassword,
} from "@/lib/users";
import type { ActionResult } from "@/lib/submission-types";

const FAIL_DELAY_MS = 800;
const LOGIN_MAX = 254;
const SECRET_INPUT_MAX = 1000;

const NOT_SIGNED_IN = "Not signed in.";
const NOT_ALLOWED = "You do not have permission to do that.";

function text(formData: FormData, key: string): string | null {
  const v = formData.get(key);
  return typeof v === "string" ? v : null;
}

function refresh(): void {
  revalidatePath("/admin", "layout");
}

/** Signed-in owner, or an error result. Re-checked on every action call. */
async function ownerOrError(): Promise<
  { ok: true; user: SessionUser } | { ok: false; error: string }
> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: NOT_SIGNED_IN };
  if (user.role !== "owner") return { ok: false, error: NOT_ALLOWED };
  return { ok: true, user };
}

export async function loginAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const login = text(formData, "login");
  const password = text(formData, "password");

  let user: SessionUser | null = null;
  let proof: OwnerProof | undefined;
  if (
    login !== null &&
    password !== null &&
    login.length <= LOGIN_MAX &&
    password.length <= SECRET_INPUT_MAX
  ) {
    try {
      const result = await authenticate(login, password);
      user = result?.user ?? null;
      proof = result?.proof;
    } catch {
      user = null;
    }
  }

  if (!user) {
    await new Promise((resolve) => setTimeout(resolve, FAIL_DELAY_MS));
    return { ok: false, error: LOGIN_FAILURE_MESSAGE };
  }

  try {
    await createSession(user, proof);
  } catch {
    return { ok: false, error: "Sign in is unavailable right now." };
  }
  if (!user.builtin) {
    try {
      await recordLogin(user.id);
    } catch {
      // Last-login time is informational; never block a sign in on it.
    }
  }
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}

export async function updateStatusAction(
  id: string,
  status: string,
): Promise<ActionResult> {
  if (!(await getSessionUser())) return { ok: false, error: NOT_SIGNED_IN };
  if (!isValidSubmissionId(id)) return { ok: false, error: "Invalid submission." };
  if (!isValidStatus(status)) return { ok: false, error: "Invalid status." };
  try {
    await setSubmissionStatus(id, status);
  } catch {
    return { ok: false, error: "Could not update the status." };
  }
  refresh();
  return { ok: true };
}

export async function deleteSubmissionAction(id: string): Promise<ActionResult> {
  if (!(await getSessionUser())) return { ok: false, error: NOT_SIGNED_IN };
  if (!isValidSubmissionId(id)) return { ok: false, error: "Invalid submission." };
  try {
    await deleteSubmission(id);
  } catch {
    return { ok: false, error: "Could not delete the submission." };
  }
  refresh();
  return { ok: true };
}

export async function createUserAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const auth = await ownerOrError();
  if (!auth.ok) return auth;
  const name = text(formData, "name");
  const email = text(formData, "email");
  const role = text(formData, "role");
  const password = text(formData, "password");
  if (!isAdminRole(role)) {
    return { ok: false, error: "Choose a valid role.", fieldErrors: { role: "Choose a valid role." } };
  }
  if (name === null || email === null || password === null) {
    return { ok: false, error: "Fill in every field." };
  }
  try {
    const result = await createUser({ name, email, role, password });
    if (!result.ok) {
      return { ok: false, error: result.error, fieldErrors: result.fieldErrors };
    }
  } catch {
    return { ok: false, error: "Could not create the user." };
  }
  refresh();
  return { ok: true, message: "User created." };
}

export async function updateUserDetailsAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const auth = await ownerOrError();
  if (!auth.ok) return auth;
  const id = text(formData, "id");
  const name = text(formData, "name");
  const email = text(formData, "email");
  if (id === null || (id !== BUILTIN_OWNER_ID && !isValidUserId(id))) {
    return { ok: false, error: "User not found." };
  }
  if (name === null || email === null) return { ok: false, error: "Fill in every field." };
  // Only the built-in owner may edit the built-in owner.
  if (id === BUILTIN_OWNER_ID && !auth.user.builtin) {
    return { ok: false, error: NOT_ALLOWED };
  }
  try {
    const result = await updateUserDetails(id, { name, email });
    if (!result.ok) {
      return { ok: false, error: result.error, fieldErrors: result.fieldErrors };
    }
  } catch {
    return { ok: false, error: "Could not save the changes." };
  }
  refresh();
  return { ok: true, message: "Details saved." };
}

export async function updateUserRoleAction(
  id: string,
  role: string,
): Promise<ActionResult> {
  const auth = await ownerOrError();
  if (!auth.ok) return auth;
  if (!isValidUserId(id)) return { ok: false, error: "User not found." };
  if (!isAdminRole(role)) return { ok: false, error: "Choose a valid role." };
  if (id === auth.user.id) return { ok: false, error: "You cannot change your own role." };
  try {
    const result = await updateUserRole(id, role);
    if (!result.ok) return { ok: false, error: result.error };
  } catch {
    return { ok: false, error: "Could not update the role." };
  }
  refresh();
  return { ok: true };
}

export async function resetUserPasswordAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const auth = await ownerOrError();
  if (!auth.ok) return auth;
  const id = text(formData, "id");
  const password = text(formData, "password");
  if (id === BUILTIN_OWNER_ID) {
    return { ok: false, error: "Change your own password on the Account page." };
  }
  if (id === null || !isValidUserId(id)) return { ok: false, error: "User not found." };
  if (password === null) return { ok: false, error: "Enter a new password." };
  try {
    const result = await setUserPassword(id, password);
    if (!result.ok) {
      return { ok: false, error: result.error, fieldErrors: result.fieldErrors };
    }
  } catch {
    return { ok: false, error: "Could not reset the password." };
  }
  refresh();
  return { ok: true, message: "Password reset. The user has been signed out." };
}

export async function deleteUserAction(id: string): Promise<ActionResult> {
  const auth = await ownerOrError();
  if (!auth.ok) return auth;
  if (!isValidUserId(id)) return { ok: false, error: "User not found." };
  if (id === auth.user.id) return { ok: false, error: "You cannot delete your own account." };
  try {
    const result = await deleteUser(id);
    if (!result.ok) return { ok: false, error: result.error };
  } catch {
    return { ok: false, error: "Could not delete the user." };
  }
  refresh();
  return { ok: true };
}

export async function changeOwnPasswordAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: NOT_SIGNED_IN };
  const current = text(formData, "current");
  const next = text(formData, "next");
  const confirm = text(formData, "confirm");
  if (current === null || next === null || confirm === null) {
    return { ok: false, error: "Fill in every field." };
  }
  if (current.length > SECRET_INPUT_MAX) {
    return { ok: false, error: "Current password is incorrect.", fieldErrors: { current: "Current password is incorrect." } };
  }
  if (next.length < PASSWORD_MIN_LENGTH || next.length > PASSWORD_MAX_LENGTH) {
    const msg = `Password must be ${PASSWORD_MIN_LENGTH} to ${PASSWORD_MAX_LENGTH} characters.`;
    return { ok: false, error: msg, fieldErrors: { next: msg } };
  }
  if (next !== confirm) {
    return { ok: false, error: "Passwords do not match.", fieldErrors: { confirm: "Passwords do not match." } };
  }
  let proof: OwnerProof | undefined;
  try {
    let recovery = false;
    let currentOk: boolean;
    if (user.builtin) {
      const v = await verifyOwnerPassword(current, await readOwnerState());
      currentOk = v.ok;
      recovery = v.recovery;
    } else {
      currentOk = await verifyUserPassword(user.id, current);
    }
    if (!currentOk) {
      await new Promise((resolve) => setTimeout(resolve, FAIL_DELAY_MS));
      return { ok: false, error: "Current password is incorrect.", fieldErrors: { current: "Current password is incorrect." } };
    }
    if (user.builtin) {
      const result = await setOwnerPassword(next, { recovery });
      if (!result.ok) {
        return { ok: false, error: result.error, fieldErrors: result.fieldErrors };
      }
      proof = dashboardProof(result.value);
    } else {
      const result = await setUserPassword(user.id, next);
      if (!result.ok) {
        return { ok: false, error: result.error, fieldErrors: result.fieldErrors };
      }
    }
  } catch {
    return { ok: false, error: "Could not change the password." };
  }
  // The change bumped sessionVersion, which signed this session out; issue a
  // fresh cookie so the user stays signed in on this browser only. The password
  // is already changed, so a failure here must not read as a failed change.
  try {
    await createSession(user, proof);
  } catch {
    refresh();
    return { ok: true, message: "Password changed. Please sign in again." };
  }
  refresh();
  return { ok: true, message: "Password changed. Other sessions were signed out." };
}
