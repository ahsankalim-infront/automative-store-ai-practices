import { ok, getAuthUser } from "@/lib/api/helpers";
import { logActivityFromRequest, actorFromJwt } from "@/lib/activity-log";
import { authCookieOptions } from "@/lib/auth/cookie";

export async function POST(request: Request) {
  const user = await getAuthUser(request);
  if (user) {
    await logActivityFromRequest(request, {
      action: "logout",
      category: "auth",
      message: `${user.email} signed out`,
      ...actorFromJwt(user),
    });
  }

  const res = ok({ message: "Logged out" });
  res.cookies.set("auth_token", "", { ...authCookieOptions(0), maxAge: 0 });
  return res;
}
