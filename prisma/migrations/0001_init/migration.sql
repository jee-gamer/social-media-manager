CREATE TABLE "SourceVideo" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "storagePath" TEXT NOT NULL,
  "originalFilename" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "sizeBytes" INTEGER NOT NULL,
  "durationSeconds" INTEGER,
  "width" INTEGER,
  "height" INTEGER,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "PostBatch" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "titleCaption" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'publishing',
  "sourceVideoId" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  "deletionRequestedAt" DATETIME,
  CONSTRAINT "PostBatch_sourceVideoId_fkey" FOREIGN KEY ("sourceVideoId") REFERENCES "SourceVideo" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "ConnectedAccount" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "platform" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "externalAccountId" TEXT NOT NULL,
  "accessTokenEncrypted" TEXT NOT NULL,
  "refreshTokenEncrypted" TEXT,
  "expiresAt" DATETIME,
  "scopes" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "PlatformPost" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "platform" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'queued',
  "platformPostId" TEXT,
  "platformMediaId" TEXT,
  "platformUrl" TEXT,
  "lastError" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  "deletedAt" DATETIME,
  "manuallyResolvedAt" DATETIME,
  "manualResolutionNote" TEXT,
  "postBatchId" TEXT NOT NULL,
  "connectedAccountId" TEXT,
  CONSTRAINT "PlatformPost_postBatchId_fkey" FOREIGN KEY ("postBatchId") REFERENCES "PostBatch" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "PlatformPost_connectedAccountId_fkey" FOREIGN KEY ("connectedAccountId") REFERENCES "ConnectedAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "ActivityLog" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "eventType" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "metadataJson" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "postBatchId" TEXT NOT NULL,
  "platformPostId" TEXT,
  CONSTRAINT "ActivityLog_postBatchId_fkey" FOREIGN KEY ("postBatchId") REFERENCES "PostBatch" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "ActivityLog_platformPostId_fkey" FOREIGN KEY ("platformPostId") REFERENCES "PlatformPost" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ConnectedAccount_platform_key" ON "ConnectedAccount"("platform");
CREATE INDEX "PlatformPost_postBatchId_idx" ON "PlatformPost"("postBatchId");
CREATE INDEX "PlatformPost_platform_idx" ON "PlatformPost"("platform");
CREATE INDEX "ActivityLog_postBatchId_idx" ON "ActivityLog"("postBatchId");
CREATE INDEX "ActivityLog_platformPostId_idx" ON "ActivityLog"("platformPostId");
