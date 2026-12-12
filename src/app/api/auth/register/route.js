import { NextResponse } from "next/server";
import User from "../../../models/user.model";
import { connectDB } from "../../../lib/db";

export async function POST(req) {
  const { userName, email, password } = await req.json();
  if (!userName || !email || !password) {
    return NextResponse.json(
      {
        success: false,
        message: "all are compulsory",
      },
      { status: 400 },
    );
  }
  await connectDB();
  const userExist = await User.findOne({ email });
  if (userExist) {
    return NextResponse.json(
      {
        success: false,
        message: "User already exist",
      },
      { status: 409 },
    );
  }

  const newUser = await User.create({ userName, email, password });

  return NextResponse.json(
    {
      success: true,
      message: "User created successfully",
      newUser,
    },
    { status: 201 },
  );
}
