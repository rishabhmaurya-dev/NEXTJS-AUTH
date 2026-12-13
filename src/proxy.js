import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { accessKey } from "./app/lib/jwt";

export async function proxy(req) {
  const pathName = req.nextUrl.pathname;

  if (
    pathName === "/api/auth/login" ||
    pathName === "/api/auth/register" ||
    pathName === "/api/auth/refresh" ||
    pathName === "/api/auth/logout"
  ) {
    return NextResponse.next();
  }

  const accessToken =
    req.cookies.get("accessToken")?.value ||
    req.headers.get("authorization")?.split(" ")[1];

  if (!accessToken) {
    if (pathName.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Token missing" },
        { status: 401 },
      );
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  try {
    // 4. Token verify karein
    const { payload } = await jwtVerify(accessToken, accessKey);

    // 5. Role-based check (Admin pages aur Admin APIs sirf admin ke liye)
    if (
      (pathName.startsWith("/admin") || pathName.startsWith("/api/admin")) &&
      payload.role !== "admin"
    ) {
      if (pathName.startsWith("/api/")) {
        return NextResponse.json(
          { success: false, message: "Forbidden: Admin access only" },
          { status: 403 },
        );
      }
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    // 6. User ki details headers mein attach karke route ko bhej dein
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-user-id", payload.userId);
    requestHeaders.set("x-user-role", payload.role);

    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  } catch (error) {
    // 7. Token invalid ya expire ho gaya ho
    if (pathName.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid or expired token" },
        { status: 401 },
      );
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }
}

// 8. Kin routes par middleware chalega
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/api/auth/:path*",
    "/api/admin/:path*",
    "/api/courses/:path*",
  ],
};
