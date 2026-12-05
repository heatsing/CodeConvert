import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const target = request.nextUrl.clone();
  if (!/[A-Z]/.test(target.pathname)) return NextResponse.next();
  target.pathname = target.pathname.toLowerCase();
  return NextResponse.redirect(target, 308);
}

export const config = { matcher: ["/:slug([a-zA-Z0-9-]*[A-Z][a-zA-Z0-9-]*)"] };
