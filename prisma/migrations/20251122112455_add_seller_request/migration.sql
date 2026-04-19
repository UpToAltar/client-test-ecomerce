-- CreateEnum
CREATE TYPE "public"."SellerRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "public"."SellerRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "shopName" VARCHAR(500) NOT NULL,
    "shopDescription" TEXT,
    "businessLicense" VARCHAR(1000),
    "taxCode" VARCHAR(100),
    "status" "public"."SellerRequestStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "rejectedById" TEXT,
    "rejectedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SellerRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SellerRequest_userId_idx" ON "public"."SellerRequest"("userId");

-- CreateIndex
CREATE INDEX "SellerRequest_status_idx" ON "public"."SellerRequest"("status");

-- AddForeignKey
ALTER TABLE "public"."SellerRequest" ADD CONSTRAINT "SellerRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SellerRequest" ADD CONSTRAINT "SellerRequest_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SellerRequest" ADD CONSTRAINT "SellerRequest_rejectedById_fkey" FOREIGN KEY ("rejectedById") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
