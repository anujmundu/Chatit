import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticateRequest } from "@/middleware/auth";

export async function GET(req: NextRequest) {
  try {
    const authResult = authenticateRequest(req);
    if (authResult instanceof NextResponse) return authResult;

    // Validate userId in token
    const { userId } = authResult as { userId?: string };
    if (!userId) {
      return NextResponse.json(
        { msg: "Invalid token: userId missing" },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        isVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return NextResponse.json({ msg: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user }, { status: 200 });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ msg: "Internal Server Error" }, { status: 500 });
  }
}
