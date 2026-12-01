ALTER TABLE "Destination"
  ADD COLUMN "region" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "gallery" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "highlights" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "practicalInfo" TEXT NOT NULL DEFAULT '';

CREATE TABLE "Departure" (
  "id" TEXT NOT NULL,
  "packageId" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "capacity" INTEGER NOT NULL,
  "published" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "Departure_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Departure_packageId_date_key" ON "Departure"("packageId", "date");
CREATE INDEX "Departure_packageId_published_date_idx" ON "Departure"("packageId", "published", "date");
ALTER TABLE "Departure" ADD CONSTRAINT "Departure_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "TravelPackage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Request" ADD COLUMN "departureId" TEXT;
CREATE INDEX "Request_departureId_idx" ON "Request"("departureId");
ALTER TABLE "Request" ADD CONSTRAINT "Request_departureId_fkey" FOREIGN KEY ("departureId") REFERENCES "Departure"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
