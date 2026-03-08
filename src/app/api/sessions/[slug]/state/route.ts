import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(_: Request, context: RouteContext) {
  const { slug } = await context.params;

  const session = await prisma.gameSession.findUnique({
    where: { slug },
    include: {
      players: {
        orderBy: {
          joinedAt: "asc",
        },
      },
      calledItems: {
        orderBy: {
          calledAt: "asc",
        },
      },
    },
  });

  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  return NextResponse.json({
    slug: session.slug,
    status: session.status,
    players: session.players.map((player) => ({
      id: player.id,
      displayName: player.displayName,
      role: player.role,
      joinedAt: player.joinedAt,
    })),
    calledNumbers: session.calledItems.map((item) => item.value),
    updatedAt: session.updatedAt,
  });
}
