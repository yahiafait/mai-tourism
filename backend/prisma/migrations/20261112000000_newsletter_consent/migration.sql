ALTER TABLE "NewsletterSubscriber"
  ADD COLUMN "consentedAt" TIMESTAMP(3),
  ADD COLUMN "unsubscribeHash" TEXT,
  ADD COLUMN "source" TEXT NOT NULL DEFAULT 'home';

CREATE UNIQUE INDEX "NewsletterSubscriber_unsubscribeHash_key" ON "NewsletterSubscriber"("unsubscribeHash");
