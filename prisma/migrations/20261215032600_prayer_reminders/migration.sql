CREATE TABLE "XamXamPrayerReminder" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "timeZone" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "XamXamPrayerReminder_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "XamXamPrayerSchedule" (
    "id" TEXT NOT NULL,
    "reminderId" TEXT NOT NULL,
    "prayerKey" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "XamXamPrayerSchedule_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "XamXamPrayerReminder_subscriptionId_key"
    ON "XamXamPrayerReminder"("subscriptionId");
CREATE INDEX "XamXamPrayerReminder_enabled_idx"
    ON "XamXamPrayerReminder"("enabled");
CREATE UNIQUE INDEX "XamXamPrayerSchedule_reminderId_prayerKey_scheduledAt_key"
    ON "XamXamPrayerSchedule"("reminderId", "prayerKey", "scheduledAt");
CREATE INDEX "XamXamPrayerSchedule_scheduledAt_sentAt_idx"
    ON "XamXamPrayerSchedule"("scheduledAt", "sentAt");

ALTER TABLE "XamXamPrayerReminder"
    ADD CONSTRAINT "XamXamPrayerReminder_subscriptionId_fkey"
    FOREIGN KEY ("subscriptionId") REFERENCES "XamXamPushSubscription"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "XamXamPrayerSchedule"
    ADD CONSTRAINT "XamXamPrayerSchedule_reminderId_fkey"
    FOREIGN KEY ("reminderId") REFERENCES "XamXamPrayerReminder"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
