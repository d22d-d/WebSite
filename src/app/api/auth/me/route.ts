import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ user: null });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        email: true,
        displayName: true,
        role: true,
        avatarUrl: true,
        bio: true,
        phone: true,
        payoutPhone: true,
        payoutOperator: true,
        wallet: {
          select: {
            availableXaf: true,
            pendingXaf: true,
          },
        },
      },
    });

    return NextResponse.json({ user });
  } catch (error: any) {
    console.error("Get /me error:", error);
    return NextResponse.json({ user: null }, { status: 500 });
  }
}
