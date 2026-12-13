import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { connectDB } from "../../../lib/db";
import User from "../../../models/user.model";

export async function GET() {
  try {
    // 1. Middleware ne jo x-user-id header set kiya hai, use padhein
    const headersList = await headers();
    const userId = headersList.get("x-user-id");

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized: User ID missing",
        },
        { status: 401 },
      );
    }

    // 2. Database connect karke user ka data nikalein
    await connectDB();
    const user = await User.findById(userId).lean();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "User not found",
        },
        { status: 404 },
      );
    }

    // 3. Profile page ke exact format (data.data.user) mein return karein
    return NextResponse.json(
      {
        success: true,
        data: {
          user: {
            id: user._id,
            userName: user.userName,
            email: user.email,
            role: user.role,
          },
        },
      },
      { status: 200 },
    );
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
