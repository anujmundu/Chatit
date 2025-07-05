import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";

export function authenticateRequest(req: NextRequest) {
  const token = req.cookies.get("token")?.value;

  if (!token) {
    return NextResponse.json(
      { msg: "Authentication required" },
      { status: 401 }
    );
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    return decoded;
  } catch (err) {
    return NextResponse.json(
      { msg: "Invalid or expired token" },
      { status: 401 }
    );
  }
}
