import { logoutAction } from "@/app/admin/actions";
import { buttonClass } from "@/components/admin/ui";

export function LogoutButton() {
  async function logout() {
    "use server";
    await logoutAction();
  }
  return (
    <form action={logout}>
      <button type="submit" className={buttonClass}>
        Log out
      </button>
    </form>
  );
}
