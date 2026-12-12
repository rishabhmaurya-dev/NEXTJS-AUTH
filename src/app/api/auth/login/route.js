import User from "../../../models/user.model";
import { connectDB } from "../../../lib/db";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { signAccessToken, signRefreshToken } from "../../../lib/jwt";

export async function POST(req) {
  try {
    const { email, password } = await req.json();

    if (!email?.trim() || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Email and password are required",
        },
        { status: 400 },
      );
    }

    await connectDB();

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
    }).select("+password");

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email or password",
        },
        { status: 401 },
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email or password",
        },
        { status: 401 },
      );
    }

    const accessToken = await signAccessToken({
      userId: user._id.toString(),
      role: user.role,
    });

    const refreshToken = await signRefreshToken({
      userId: user._id.toString(),
      role: user.role,
    });

    // ✅ 1. Response ko pehle variable mein store karein
    const response = NextResponse.json(
      {
        success: true,
        message: "Login successful",
        data: {
          accessToken,
          user: {
            id: user._id,
            userName: user.userName, // ✅ Model ke exact field name se match
            email: user.email,
            role: user.role,
          },
        },
      },
      { status: 200 },
    );

    // ✅ 2. Cookie set karein (path: "/" ke saath)
    response.cookies.set("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: "/",
    });

    // ✅ 3. Ab response return karein
    return response;
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error.message || "Internal Server Error",
      },
      { status: 500 },
    );
  }
}
