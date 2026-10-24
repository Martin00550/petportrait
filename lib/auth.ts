import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifySession } from "./security";
export async function isAdmin() {
  return verifySession(
    (await cookies()).get("portrait_admin")?.value,
    process.env.ADMIN_SESSION_SECRET,
  );
}
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
