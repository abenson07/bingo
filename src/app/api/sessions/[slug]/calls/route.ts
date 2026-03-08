import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { isValidCallNumber } from "@/lib/session";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

const callSchema = z.object({
  value: z.number(),
  hostToken: z.string().min(16),
});

export async function GET(_: Request, context: RouteContext) {
  const { slug } = await context.params;

  const session = await prisma.gameSession.findUnique({
    where: { slug },
    include: {
      calledItems: {
        orderBy: { calledAt: "asc" },
      },
    },
  });

  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  return NextResponse.json({
    calledNumbers: session.calledItems.map((item) => item.value),
  });
}

export async function POST(request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const parsed = callSchema.safeParse(await request.json().catch(() => ({})));

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid call payload" }, { status: 400 });
  }

  if (!isValidCallNumber(parsed.data.value)) {
    return NextResponse.json({ error: "Call number must be 1 to 75" }, { status: 400 });
  }

  const session = await prisma.gameSession.findUnique({
    where: { slug },
    include: {
      players: {
        where: { role: "HOST" },
        take: 1,
      },
    },
  });

  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  if (session.status !== "OPEN") {
    return NextResponse.json({ error: "Session is closed" }, { status: 400 });
  }

  if (session.hostToken !== parsed.data.hostToken) {
    return NextResponse.json({ error: "Unauthorized host token" }, { status: 401 });
  }

  try {
    await prisma.calledItem.create({
      data: {
        sessionId: session.id,
        value: parsed.data.value,
        calledByPlayerId: session.players[0]?.id,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json({
        calledNumber: parsed.data.value,
        alreadyCalled: true,
      });
    }
    throw error;
  }

  return NextResponse.json({
    calledNumber: parsed.data.value,
    alreadyCalled: false,
  });
}
