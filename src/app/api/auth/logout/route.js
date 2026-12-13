import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { connectDB } from "../../../lib/db";
import User from "../../../models/user.model";
import { verifyRefreshToken } from "../../../lib/jwt";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get("refreshToken")?.value;

    // Optional: Agar refreshToken valid hai aur tokenVersion use kar rahe hain to increment karein
    if (refreshToken) {
      try {
        const decoded = await verifyRefreshToken(refreshToken);
        if (decoded?.userId) {
          await connectDB();
          await User.findByIdAndUpdate(decoded.userId, {
            $inc: { tokenVersion: 1 },
          });
        }
      } catch {
        // Token pehle se expire ho to bhi logout successful hona chahiye
      }
    }

    const response = NextResponse.json(
      {
        success: true,
        message: "Logged out successfully",
      },
      { status: 200 },
    );

    // ✅ HttpOnly refreshToken cookie ko clear karein
    response.cookies.set("refreshToken", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 0,
      path: "/",
    });

    return response;
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error.message || "Logout failed",
      },
      { status: 500 },
    );
  }
}
