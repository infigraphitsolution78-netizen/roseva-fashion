import { NextRequest, NextResponse } from "next/server";

// Expose the pathname to server components (layouts can't read it directly)
export function middleware(req: NextRequest) {
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-pathname", req.nextUrl.pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|demo/|uploads/).*)"],
};
