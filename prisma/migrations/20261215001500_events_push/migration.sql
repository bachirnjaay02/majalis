CREATE TYPE "XamXamEventType" AS ENUM ('magal', 'ramadan', 'evenement');

CREATE TABLE "XamXamEvent" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "arabicTitle" TEXT,
    "type" "XamXamEventType" NOT NULL,
    "date" DATE NOT NULL,
    "hijri" TEXT,
    "location" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "provisional" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "XamXamEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "XamXamPushSubscription" (
    "id" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "XamXamPushSubscription_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "XamXamPushSubscription_endpoint_key"
    ON "XamXamPushSubscription"("endpoint");
CREATE INDEX "XamXamEvent_date_idx" ON "XamXamEvent"("date");
