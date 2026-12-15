CREATE TABLE "XamXamWirdReminder" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "wirdId" TEXT NOT NULL,
    "time" TEXT NOT NULL,
    "timeZone" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "lastSentLocalDate" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "XamXamWirdReminder_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "XamXamWirdReminder_subscriptionId_key"
    ON "XamXamWirdReminder"("subscriptionId");
CREATE INDEX "XamXamWirdReminder_enabled_time_idx"
    ON "XamXamWirdReminder"("enabled", "time");

ALTER TABLE "XamXamWirdReminder"
    ADD CONSTRAINT "XamXamWirdReminder_subscriptionId_fkey"
    FOREIGN KEY ("subscriptionId") REFERENCES "XamXamPushSubscription"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "XamXamWirdReminder"
    ADD CONSTRAINT "XamXamWirdReminder_wirdId_fkey"
    FOREIGN KEY ("wirdId") REFERENCES "XamXamWird"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
