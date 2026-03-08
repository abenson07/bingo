import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { normalizeDisplayName } from "@/lib/session";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

const joinSchema = z.object({
  displayName: z.string().min(1).max(64),
});

export async function POST(request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const parsed = joinSchema.safeParse(await request.json().catch(() => ({})));

  if (!parsed.success) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  const session = await prisma.gameSession.findUnique({
    where: { slug },
    select: {
      id: true,
      status: true,
    },
  });

  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  if (session.status !== "OPEN") {
    return NextResponse.json({ error: "Session is closed" }, { status: 400 });
  }

  const player = await prisma.player.create({
    data: {
      sessionId: session.id,
      displayName: normalizeDisplayName(parsed.data.displayName),
      role: "PLAYER",
    },
  });

  return NextResponse.json({
    playerId: player.id,
    displayName: player.displayName,
  });
}
