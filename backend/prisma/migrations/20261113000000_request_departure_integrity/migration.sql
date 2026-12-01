-- A request with a departure must reference the same package as that departure.
-- Abort without changing data if an older row violates the new relationship.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "Request" r
    JOIN "Departure" d ON d.id = r."departureId"
    WHERE r."packageId" IS DISTINCT FROM d."packageId"
  ) THEN
    RAISE EXCEPTION 'Request departure/package mismatch: repair existing rows before migration';
  END IF;
END $$;

ALTER TABLE "Departure" ADD CONSTRAINT "Departure_id_packageId_key" UNIQUE ("id", "packageId");
ALTER TABLE "Request" DROP CONSTRAINT "Request_departureId_fkey";
ALTER TABLE "Request" ADD CONSTRAINT "Request_departure_requires_package" CHECK ("departureId" IS NULL OR "packageId" IS NOT NULL);
ALTER TABLE "Request" ADD CONSTRAINT "Request_departureId_packageId_fkey"
  FOREIGN KEY ("departureId", "packageId") REFERENCES "Departure"("id", "packageId")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "TravelPackage_published_featured_title_id_idx" ON "TravelPackage"("published", "featured", "title", "id");
CREATE INDEX "Request_status_createdAt_idx" ON "Request"("status", "createdAt");
CREATE INDEX "Request_packageId_departureId_kind_status_idx" ON "Request"("packageId", "departureId", "kind", "status");
DROP INDEX "Request_packageId_idx";
