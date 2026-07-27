/** Cookie options for auth_token — prefer HTTPS detection / explicit override. */
export function authCookieOptions(maxAge = 604800) {
  const secure =
    process.env.COOKIE_SECURE === "true" ||
    (process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false");

  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    maxAge,
    path: "/",
  };
}
