CREATE TABLE "FlightSearch" (
  "id" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "origin" TEXT NOT NULL,
  "destination" TEXT NOT NULL,
  "departureDate" TEXT NOT NULL,
  "returnDate" TEXT,
  "passengers" INTEGER NOT NULL,
  "cabin" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "resultCount" INTEGER NOT NULL DEFAULT 0,
  "cached" BOOLEAN NOT NULL DEFAULT false,
  "error" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "FlightSearch_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "FlightSearch_createdAt_idx" ON "FlightSearch"("createdAt");
CREATE INDEX "FlightSearch_origin_destination_idx" ON "FlightSearch"("origin", "destination");
