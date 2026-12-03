"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createSession,
  destroySession,
  isAdmin,
  verifyPassword,
} from "@/lib/auth";
import {
  deleteSubmission,
  isValidStatus,
  isValidSubmissionId,
  setSubmissionStatus,
} from "@/lib/submissions";
import type { ActionResult } from "@/lib/submission-types";

const FAIL_DELAY_MS = 800;
const MAX_PASSWORD_LENGTH = 1000;

export async function loginAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const password = formData.get("password");
  const ok =
    typeof password === "string" &&
    password.length <= MAX_PASSWORD_LENGTH &&
    verifyPassword(password);

  if (!ok) {
    await new Promise((resolve) => setTimeout(resolve, FAIL_DELAY_MS));
    return { ok: false, error: "Incorrect password." };
  }

  try {
    await createSession();
  } catch {
    return { ok: false, error: "Sign in is unavailable right now." };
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
  if (!(await isAdmin())) return { ok: false, error: "Not signed in." };
  if (!isValidSubmissionId(id)) return { ok: false, error: "Invalid submission." };
  if (!isValidStatus(status)) return { ok: false, error: "Invalid status." };
  try {
    await setSubmissionStatus(id, status);
  } catch {
    return { ok: false, error: "Could not update the status." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function deleteSubmissionAction(id: string): Promise<ActionResult> {
  if (!(await isAdmin())) return { ok: false, error: "Not signed in." };
  if (!isValidSubmissionId(id)) return { ok: false, error: "Invalid submission." };
  try {
    await deleteSubmission(id);
  } catch {
    return { ok: false, error: "Could not delete the submission." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}
