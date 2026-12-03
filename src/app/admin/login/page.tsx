import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/LoginForm";
import { focusRing } from "@/components/admin/ui";
import { getSessionUser } from "@/lib/auth";

export const metadata = { title: "Sign in" };

async function RedirectIfSignedIn() {
  if (await getSessionUser()) redirect("/admin");
  return null;
}

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="w-full max-w-sm">
        <Image
          src="/brand/birbaux-logo-mark.svg"
          alt=""
          width={44}
          height={44}
          className="mb-8 h-11 w-11"
          priority
        />
        <h1 className="text-3xl font-bold tracking-tight">Sign in</h1>
        <p className="mb-8 mt-2 text-sm leading-relaxed text-ink-muted">
          Birbaux Records admin. Use your email, or admin for the built-in
          owner account.
        </p>
        <LoginForm />
        <p className="mt-10 text-sm">
          <Link
            href="/"
            className={`rounded-sm text-ink-muted underline underline-offset-4 hover:text-ink ${focusRing}`}
          >
            Back to the public site
          </Link>
        </p>
      </div>
    </main>
  );
}
