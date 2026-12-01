CREATE TABLE "CruiseOffer" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "image" TEXT NOT NULL,
  "gallery" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "destination" TEXT NOT NULL,
  "departurePort" TEXT NOT NULL,
  "arrivalPort" TEXT NOT NULL DEFAULT '',
  "company" TEXT NOT NULL,
  "ship" TEXT NOT NULL DEFAULT '',
  "durationDays" INTEGER NOT NULL,
  "departureDates" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "maxTravelers" INTEGER,
  "price" INTEGER,
  "promotionText" TEXT NOT NULL DEFAULT '',
  "itinerary" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "cabinTypes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "inclusions" TEXT NOT NULL DEFAULT '',
  "exclusions" TEXT NOT NULL DEFAULT '',
  "conditions" TEXT NOT NULL DEFAULT '',
  "featured" BOOLEAN NOT NULL DEFAULT false,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CruiseOffer_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CruiseOffer_slug_key" ON "CruiseOffer"("slug");
CREATE INDEX "CruiseOffer_published_featured_destination_idx" ON "CruiseOffer"("published", "featured", "destination");
CREATE INDEX "CruiseOffer_company_idx" ON "CruiseOffer"("company");
ALTER TABLE "Request" ADD COLUMN "cruiseId" TEXT;
CREATE INDEX "Request_cruiseId_idx" ON "Request"("cruiseId");
ALTER TABLE "Request" ADD CONSTRAINT "Request_cruiseId_fkey" FOREIGN KEY ("cruiseId") REFERENCES "CruiseOffer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
