import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { authenticateRequest } from "@/middleware/auth";

export async function POST(req: NextRequest) {
  try {
    const authResult = authenticateRequest(req);
    if (authResult instanceof NextResponse) return authResult;

    const { userId } = authResult as { userId?: string };
    if (!userId) {
      return NextResponse.json(
        { msg: "Invalid token: userId missing" },
        { status: 401 }
      );
    }

    const { message, receiverId } = await req.json();
    if (!message || !receiverId) {
      return NextResponse.json(
        { msg: "Message and receiverId are required" },
        { status: 400 }
      );
    }
    if (receiverId === userId) {
      return NextResponse.json(
        { msg: "Cannot send message to yourself" },
        { status: 400 }
      );
    }

    // Always store userAId < userBId for uniqueness
    const [userAId, userBId] = [userId, receiverId].sort();

    // Find existing direct chat between these two users (in both orders)
    let chat = await prisma.chat.findFirst({
      where: {
        OR: [
          { AND: [{ userAId: userAId }, { userBId: userBId }] },
          { AND: [{ userAId: userBId }, { userBId: userAId }] },
        ],
      },
      include: {
        userA: { select: { id: true, name: true, email: true } },
        userB: { select: { id: true, name: true, email: true } },
        messages: {
          orderBy: { createdAt: "asc" },
          include: {
            sender: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    if (!chat) {
      chat = await prisma.chat.create({
        data: {
          userAId,
          userBId,
        },
        include: {
          userA: { select: { id: true, name: true, email: true } },
          userB: { select: { id: true, name: true, email: true } },
          messages: {
            orderBy: { createdAt: "asc" },
            include: {
              sender: { select: { id: true, name: true, email: true } },
            },
          },
        },
      });
    }

    // Create the message
    const newMessage = await prisma.message.create({
      data: {
        content: message,
        chatId: chat.id,
        senderId: userId,
      },
    });

    return NextResponse.json(
      { msg: "Message sent", chatId: chat.id, message: newMessage },
      { status: 201 }
    );
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ msg: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const authResult = authenticateRequest(req);
    if (authResult instanceof NextResponse) return authResult;

    const { userId } = authResult as { userId?: string };
    if (!userId) {
      return NextResponse.json(
        { msg: "Invalid token: userId missing" },
        { status: 401 }
      );
    }

    // Find all chats where the user is userA or userB
    const chats = await prisma.chat.findMany({
      where: {
        OR: [{ userAId: userId }, { userBId: userId }],
      },
      include: {
        userA: { select: { id: true, name: true, email: true } },
        userB: { select: { id: true, name: true, email: true } },
        messages: {
          orderBy: { createdAt: "asc" },
          include: {
            sender: { select: { id: true, name: true, email: true } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({ chats }, { status: 200 });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ msg: "Internal Server Error" }, { status: 500 });
  }
}
