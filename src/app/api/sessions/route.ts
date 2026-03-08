import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { createHostToken, createSessionSlug, normalizeDisplayName } from "@/lib/session";

const createSessionSchema = z.object({
  hostName: z.string().optional(),
});

async function generateUniqueSlug(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const slug = createSessionSlug();
    const exists = await prisma.gameSession.findUnique({ where: { slug } });
    if (!exists) {
      return slug;
    }
  }
  throw new Error("Could not generate unique session slug");
}

export async function POST(request: Request) {
  const parsed = createSessionSchema.safeParse(await request.json().catch(() => ({})));

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const slug = await generateUniqueSlug();
  const hostToken = createHostToken();
  const hostName = normalizeDisplayName(parsed.data.hostName ?? "") || "Caller";

  const session = await prisma.gameSession.create({
    data: {
      slug,
      hostToken,
      players: {
        create: {
          displayName: hostName,
          role: "HOST",
        },
      },
    },
  });

  const origin = new URL(request.url).origin;

  return NextResponse.json({
    slug: session.slug,
    hostToken,
    hostUrl: `${origin}/host/${session.slug}?token=${hostToken}`,
    participantUrl: `${origin}/join/${session.slug}`,
  });
}
