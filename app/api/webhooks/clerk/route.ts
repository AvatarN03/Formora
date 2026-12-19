import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { NextResponse, type NextRequest } from "next/server";

import { handleClerkWebhookRequest } from "@/lib/clerk-webhook";
import prisma from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const signingSecret = process.env.CLERK_WEBHOOK_SIGNING_SECRET?.trim();

  const result = await handleClerkWebhookRequest(request, {
    signingSecret,
    verify: (req) => verifyWebhook(req, { signingSecret }),
    deleteFormsByUserId: async (userId) => {
      const deleted = await prisma.form.deleteMany({
        where: { userId },
      });
      return deleted.count;
    },
  });

  return NextResponse.json(result.body, { status: result.status });
}
