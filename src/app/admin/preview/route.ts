import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-session";

/** Opens a public page with the drafts in it (`?path=`), or leaves the preview (`?exit`). */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const path = query.get("path") ?? "/home";
  const safe = /^\/(?![/\\])(?!admin)[\w/#-]*$/.test(path) ? path : "/home";
  const mode = await draftMode();
  if (query.has("exit")) {
    mode.disable();
    redirect(safe);
  }
  if (!(await getAdmin())) redirect("/admin/login");
  mode.enable();
  redirect(safe);
}
