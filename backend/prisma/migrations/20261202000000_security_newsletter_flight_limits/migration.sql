CREATE TABLE "NewsletterSignupChallenge" (
  "hash" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "expires" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "NewsletterSignupChallenge_pkey" PRIMARY KEY ("hash")
);
CREATE UNIQUE INDEX "NewsletterSignupChallenge_email_key" ON "NewsletterSignupChallenge"("email");
CREATE INDEX "NewsletterSignupChallenge_expires_idx" ON "NewsletterSignupChallenge"("expires");
ALTER TABLE "FlightSearch" ADD COLUMN "visitorHash" TEXT;
CREATE INDEX "FlightSearch_visitorHash_createdAt_idx" ON "FlightSearch"("visitorHash", "createdAt");
