import { LoginForm } from "@/components/admin/LoginForm";

export default function AdminLoginPage() {
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-2 text-3xl font-bold tracking-tight">Admin sign in</h1>
      <p className="mb-8 text-sm text-ink-muted">
        Enter the admin password to view demos and messages.
      </p>
      <LoginForm />
    </div>
  );
}
