import type { WebhookEvent } from "@clerk/backend/webhooks";

export type ClerkWebhookResult = {
  status: number;
  body: Record<string, unknown>;
};

export type ClerkWebhookDeps<TRequest extends Request = Request> = {
  signingSecret?: string;
  verify: (request: TRequest) => Promise<WebhookEvent>;
  deleteFormsByUserId: (userId: string) => Promise<number>;
};

/**
 * Verifies an incoming Clerk webhook request and executes account lifecycle
 * cleanup (deleting all forms owned by a deleted user, cascading submissions).
 */
export async function handleClerkWebhookRequest<TRequest extends Request>(
  request: TRequest,
  deps: ClerkWebhookDeps<TRequest>,
): Promise<ClerkWebhookResult> {
  if (!deps.signingSecret) {
    console.error("CLERK_WEBHOOK_SIGNING_SECRET is not configured.");
    return {
      status: 500,
      body: { error: "Webhook signing secret is not configured." },
    };
  }

  let event: WebhookEvent;
  try {
    event = await deps.verify(request);
  } catch (error) {
    console.warn("Clerk webhook verification failed:", error);
    return {
      status: 400,
      body: { error: "Invalid webhook signature." },
    };
  }

  if (event.type === "user.deleted") {
    const userId = typeof event.data.id === "string" ? event.data.id.trim() : "";
    if (!userId) {
      return {
        status: 400,
        body: { error: "Missing deleted user ID." },
      };
    }

    try {
      const deletedForms = await deps.deleteFormsByUserId(userId);
      return {
        status: 200,
        body: { received: true, deletedForms },
      };
    } catch (error) {
      console.error(`Failed to delete forms for Clerk user ${userId}:`, error);
      return {
        status: 500,
        body: { error: "Failed to clean up user data." },
      };
    }
  }

  return {
    status: 200,
    body: { received: true },
  };
}
