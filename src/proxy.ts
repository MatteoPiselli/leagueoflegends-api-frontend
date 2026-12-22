import { type NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { getAuthSecret } from "@/auth-secret";
import { SIGN_IN_PATH } from "@/features/auth/routes";

/**
 * First barrier: without a valid session cookie, every page leads to the sign-in page.
 * Whether the account may still use the app is checked by `requireUser` in each page.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const token = await getToken({ req: request, secret: getAuthSecret() });
  if (token?.sub) return NextResponse.next();

  const signIn = new URL(SIGN_IN_PATH, request.url);
  const { pathname, search } = request.nextUrl;
  if (pathname !== "/") signIn.searchParams.set("callbackUrl", pathname + search);
  return NextResponse.redirect(signIn);
}

export const config = {
  // Everything except the two public pages, Auth.js's own routes and static files.
  matcher: ["/((?!connexion(?:/|$)|acces(?:/|$)|api/auth/|_next/static|_next/image|icon\\.svg$|favicon\\.ico$).*)"],
};
