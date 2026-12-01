CREATE TABLE "ContentTranslation" (
  "id" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "locale" TEXT NOT NULL,
  "draft" JSONB NOT NULL,
  "published" JSONB,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "publishedAt" TIMESTAMP(3),
  CONSTRAINT "ContentTranslation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ContentTranslation_kind_entityId_locale_key" ON "ContentTranslation"("kind","entityId","locale");
CREATE INDEX "ContentTranslation_kind_locale_entityId_idx" ON "ContentTranslation"("kind","locale","entityId");
