CREATE TABLE "XamXamJangLesson" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "arabicTitle" TEXT,
    "subtitle" TEXT,
    "themes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "language" "XamXamLanguage" NOT NULL DEFAULT 'ARABE',
    "description" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "XamXamJangLesson_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "XamXamJangPassage" (
    "id" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 1,
    "arabic" TEXT NOT NULL,
    "transliteration" TEXT NOT NULL DEFAULT '',
    "translation" TEXT NOT NULL DEFAULT '',
    "explanation" TEXT,
    "keywords" JSONB NOT NULL DEFAULT '[]',
    "audioUrl" TEXT,
    "quizQuestion" TEXT,
    "quizOptions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "quizAnswerIndex" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "XamXamJangPassage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "XamXamJangLesson_published_order_idx"
    ON "XamXamJangLesson"("published", "order");

CREATE INDEX "XamXamJangPassage_lessonId_order_idx"
    ON "XamXamJangPassage"("lessonId", "order");

ALTER TABLE "XamXamJangPassage"
    ADD CONSTRAINT "XamXamJangPassage_lessonId_fkey"
    FOREIGN KEY ("lessonId") REFERENCES "XamXamJangLesson"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
