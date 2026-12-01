CREATE TYPE "Priority" AS ENUM ('BASSE','NORMALE','HAUTE');
ALTER TABLE "Request" ADD COLUMN "priority" "Priority" NOT NULL DEFAULT 'NORMALE';
ALTER TABLE "Destination" ADD COLUMN "archived" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Destination" ADD COLUMN "seoTitle" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Destination" ADD COLUMN "seoDescription" TEXT NOT NULL DEFAULT '';

CREATE TABLE "RequestActivity" (
  "id" TEXT NOT NULL,
  "requestId" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "beforeStatus" "Status",
  "afterStatus" "Status",
  "note" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RequestActivity_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "RequestActivity_requestId_createdAt_idx" ON "RequestActivity"("requestId","createdAt");
ALTER TABLE "RequestActivity" ADD CONSTRAINT "RequestActivity_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "Request"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ClientNote" (
  "id" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "authorId" TEXT NOT NULL,
  "text" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ClientNote_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ClientNote_clientId_createdAt_idx" ON "ClientNote"("clientId","createdAt");
ALTER TABLE "ClientNote" ADD CONSTRAINT "ClientNote_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SiteContent" (
  "key" TEXT NOT NULL,
  "draft" JSONB NOT NULL,
  "published" JSONB,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "publishedAt" TIMESTAMP(3),
  CONSTRAINT "SiteContent_pkey" PRIMARY KEY ("key")
);
