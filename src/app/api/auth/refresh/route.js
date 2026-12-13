import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { connectDB } from "../../../lib/db";
import User from "../../../models/user.model";
import {
  verifyRefreshToken,
  signAccessToken,
  signRefreshToken,
} from "../../../lib/jwt";

export async function POST() {
  try {
    // 1. Purana refreshToken cookie se nikalein
    const cookieStore = await cookies();
    const oldRefreshToken = cookieStore.get("refreshToken")?.value;

    if (!oldRefreshToken) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized: Refresh token missing",
        },
        { status: 401 },
      );
    }

    // 2. Purane refreshToken ko verify karein
    const decoded = await verifyRefreshToken(oldRefreshToken);
    if (!decoded?.userId) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized: Invalid or expired refresh token",
        },
        { status: 401 },
      );
    }

    // 3. Database se user check karein
    await connectDB();
    const user = await User.findById(decoded.userId);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "User not found",
        },
        { status: 404 },
      );
    }

    // 4. Token version check (agar logout se invalidate hua ho)
    if (
      decoded.tokenVersion !== undefined &&
      decoded.tokenVersion !== user.tokenVersion
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Session expired. Please login again.",
        },
        { status: 401 },
      );
    }

    // 5. Token Rotation: Dono naye tokens generate karein
    const payload = {
      userId: user._id.toString(),
      role: user.role,
      ...(user.tokenVersion !== undefined && {
        tokenVersion: user.tokenVersion,
      }),
    };

    const newAccessToken = await signAccessToken(payload);
    const newRefreshToken = await signRefreshToken(payload);

    // 6. Response taiyar karein
    const response = NextResponse.json(
      {
        success: true,
        message: "Tokens rotated successfully",
        data: {
          accessToken: newAccessToken,
        },
      },
      { status: 200 },
    );

    // 7. Naye refreshToken se purani cookie ko overwrite karein
    response.cookies.set("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: "/",
    });

    return response;
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error.message || "Invalid or expired refresh token",
      },
      { status: 401 },
    );
  }
}
