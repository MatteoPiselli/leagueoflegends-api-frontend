import type { NextRequest } from "next/server";
import NextAuth from "next-auth";
import { getAuthOptions } from "@/auth";

type RouteContext = { params: Promise<{ nextauth: string[] }> };

// The options are built per request: reading the secrets at import time would make `next build` need them.
function handler(request: NextRequest, context: RouteContext): Promise<Response> {
  return NextAuth(request, context, getAuthOptions()) as Promise<Response>;
}

export { handler as GET, handler as POST };
