import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { getAuthSecret } from "@/auth-secret";
import { ACCESS_PATH, SIGN_IN_PATH } from "@/features/auth/routes";

const PUBLIC_PATHS = [SIGN_IN_PATH, ACCESS_PATH];

/**
 * The app answers on several addresses (on Vercel, one per deployment plus one per branch),
 * but Discord sends the visitor back to `NEXTAUTH_URL` only. The cookies that protect the
 * sign-in belong to the address it started from: started anywhere else, it always fails.
 * So every visit is first moved to that one address.
 */
function canonicalRedirect(request: NextRequest): NextResponse | null {
  const canonical = process.env.NEXTAUTH_URL;
  if (!canonical || !/^https?:\/\//.test(canonical) || !URL.canParse(canonical)) return null;
  // Read the way Next reads the request, so that both sides are normalised alike.
  const { origin } = new NextRequest(canonical).nextUrl;
  // `nextUrl`, not the Host header: Next rewrites a redirect to the origin it sees itself on
  // into a relative one, so going by the header could loop (seen with 127.0.0.1 in place of
  // localhost under `next start`, which this check therefore leaves alone).
  if (request.nextUrl.origin === origin) return null;
  const { pathname, search } = request.nextUrl;
  // Concatenated, not resolved: resolving a path such as `//host` would change the host.
  return NextResponse.redirect(new URL(origin + pathname + search));
}

/**
 * First barrier: without a valid session cookie, every page leads to the sign-in page.
 * Whether the account may still use the app is checked by `requireUser` in each page.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const moved = canonicalRedirect(request);
  if (moved) return moved;

  const { pathname, search } = request.nextUrl;
  if (PUBLIC_PATHS.includes(pathname)) return NextResponse.next();

  const token = await getToken({ req: request, secret: getAuthSecret() });
  if (token?.sub) return NextResponse.next();

  const signIn = new URL(SIGN_IN_PATH, request.url);
  if (pathname !== "/") signIn.searchParams.set("callbackUrl", pathname + search);
  return NextResponse.redirect(signIn);
}

export const config = {
  // Everything except Auth.js's own routes and static files.
  matcher: ["/((?!api/auth/|_next/static|_next/image|icon\\.svg$|favicon\\.ico$).*)"],
};
