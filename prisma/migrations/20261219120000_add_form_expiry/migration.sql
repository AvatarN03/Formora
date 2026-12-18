-- Add optional form expiration timestamp and composite live-form index.
ALTER TABLE "Form" ADD COLUMN "expiresAt" TIMESTAMP(3);

CREATE INDEX "Form_userId_published_expiresAt_idx" ON "Form"("userId", "published", "expiresAt");
