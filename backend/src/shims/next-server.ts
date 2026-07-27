type CookieOptions = {
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "lax" | "strict" | "none" | boolean;
  maxAge?: number;
  path?: string;
  domain?: string;
  expires?: Date;
};

function serializeCookie(name: string, value: string, options: CookieOptions = {}): string {
  const parts = [`${name}=${encodeURIComponent(value)}`];
  if (options.maxAge != null) parts.push(`Max-Age=${Math.floor(options.maxAge)}`);
  if (options.domain) parts.push(`Domain=${options.domain}`);
  if (options.path) parts.push(`Path=${options.path}`);
  if (options.expires) parts.push(`Expires=${options.expires.toUTCString()}`);
  if (options.httpOnly) parts.push("HttpOnly");
  if (options.secure) parts.push("Secure");
  if (options.sameSite) {
    const ss =
      typeof options.sameSite === "boolean"
        ? options.sameSite
          ? "Strict"
          : undefined
        : options.sameSite.charAt(0).toUpperCase() + options.sameSite.slice(1);
    if (ss) parts.push(`SameSite=${ss}`);
  }
  return parts.join("; ");
}

export class NextResponse extends Response {
  private _cookies: string[] = [];

  cookies = {
    set: (name: string, value: string, options?: CookieOptions) => {
      this._cookies.push(serializeCookie(name, value, options));
      // Refresh Set-Cookie header(s)
      const headers = new Headers(this.headers);
      headers.delete("set-cookie");
      for (const c of this._cookies) headers.append("set-cookie", c);
      // Response headers are immutable after construction in some runtimes;
      // rebuild via prototype trick — store for adapter to read.
      (this as unknown as { __setCookies: string[] }).__setCookies = this._cookies;
    },
  };

  static json(body: unknown, init?: ResponseInit): NextResponse {
    const headers = new Headers(init?.headers);
    if (!headers.has("content-type")) {
      headers.set("content-type", "application/json; charset=utf-8");
    }
    return new NextResponse(JSON.stringify(body), { ...init, headers });
  }
}

export function getSetCookies(res: Response): string[] {
  const custom = (res as unknown as { __setCookies?: string[] }).__setCookies;
  if (custom?.length) return custom;
  const out: string[] = [];
  if (typeof res.headers.getSetCookie === "function") {
    return res.headers.getSetCookie();
  }
  const single = res.headers.get("set-cookie");
  if (single) out.push(single);
  return out;
}
