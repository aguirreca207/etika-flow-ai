import { NextResponse, type NextRequest } from "next/server";

const protectedPrefixes = ["/dashboard", "/clients", "/documents", "/settings"];
const protectedExact = ["/"];

export function proxy(request: NextRequest) {
  const isProtected =
    protectedExact.includes(request.nextUrl.pathname) ||
    protectedPrefixes.some((prefix) => request.nextUrl.pathname.startsWith(prefix));

  if (!isProtected) {
    return NextResponse.next();
  }

  const hasSession =
    request.cookies.has("authjs.session-token") || request.cookies.has("__Secure-authjs.session-token");

  if (!hasSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("auth", "required");
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/dashboard/:path*", "/clients/:path*", "/documents/:path*", "/settings/:path*"],
};
