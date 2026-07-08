# Social Media Manager Implementation Plan

## Goal

Build a private/local website for one Owner to publish one Short-Form Video and one Title/Caption to multiple social platforms from a centralized dashboard.

The app must:

- Publish immediately after the Owner confirms a Publish Action.
- Use one Title/Caption field only.
- Save every Publish Action as a Post Batch.
- Track one Platform Post per selected platform.
- Allow Partial Success and notify the Owner clearly in-app.
- Allow Retry for failed Platform Posts without duplicating successful ones.
- Keep the Source Video for preview and retry.
- Allow Deletion Attempts while preserving Post Batch history.
- Allow Manual Resolution when a platform post is handled outside the app.
- Show all supported platforms, including not-configured states.
- Never read real `.env` files during implementation or runtime inspection.

Supported platforms:

- YouTube
- TikTok
- Instagram
- X
- Facebook

## V1 Decisions

These decisions are also captured in `CONTEXT.md` and `docs/adr/`.

- Single Owner only.
- No website login in v1.
- Private/local deployment only.
- Next.js with TypeScript.
- SQLite with Prisma.
- Local filesystem video storage.
- In-process job queue.
- Real platform adapter structure from the start.
- Platforms without credentials are visible but disabled.
- Only configured and connected platforms can be selected for publishing.
- No drafts.
- No scheduling.
- No automatic Video Transformation.
- No external notifications.
- One Connected Account per platform.
- Facebook publishing targets a Facebook Page.
- Instagram publishing targets an Instagram Professional Account.
- Short-Form Video duration limit is one minute.

## Recommended Stack

- Next.js App Router with TypeScript.
- Prisma with SQLite.
- Local filesystem storage under an app-controlled upload directory.
- In-process job queue for publish, retry, and deletion work.
- Server-side platform adapters for OAuth, publishing, deletion, and capability reporting.
- Tailwind CSS or plain CSS modules for UI.
- Vitest for unit tests.
- Playwright for end-to-end tests once the main flows exist.

## Core Data Model

### PostBatch

One saved Publish Action containing one Source Video, one Title/Caption, and one or more Platform Posts.

Suggested fields:

- `id`
- `titleCaption`
- `sourceVideoId`
- `status`
- `createdAt`
- `updatedAt`
- `deletionRequestedAt`

Suggested statuses:

- `publishing`
- `partially_published`
- `published`
- `publish_failed`
- `deleting`
- `partially_deleted`
- `deleted`
- `delete_failed`
- `manually_resolved`

### PlatformPost

The platform-specific copy of a Post Batch.

Suggested fields:

- `id`
- `postBatchId`
- `platform`
- `connectedAccountId`
- `status`
- `platformPostId`
- `platformMediaId`
- `platformUrl`
- `lastError`
- `createdAt`
- `updatedAt`
- `deletedAt`
- `manuallyResolvedAt`
- `manualResolutionNote`

Suggested statuses:

- `queued`
- `publishing`
- `published`
- `publish_failed`
- `deleting`
- `deleted`
- `delete_failed`
- `delete_unsupported`
- `manually_resolved`

### SourceVideo

The retained local video file used for preview and retry.

Suggested fields:

- `id`
- `storagePath`
- `originalFilename`
- `mimeType`
- `sizeBytes`
- `durationSeconds`
- `width`
- `height`
- `createdAt`

### ConnectedAccount

The one authorized account for a supported platform.

Suggested fields:

- `id`
- `platform`
- `displayName`
- `externalAccountId`
- `accessTokenEncrypted`
- `refreshTokenEncrypted`
- `expiresAt`
- `scopes`
- `createdAt`
- `updatedAt`

Tokens should be encrypted at rest.

### ActivityLog

A visible event history for Post Batches and Platform Posts.

Suggested fields:

- `id`
- `postBatchId`
- `platformPostId`
- `eventType`
- `message`
- `metadataJson`
- `createdAt`

## User Workflows

### Configure Platform Credentials

1. Owner opens the platform settings page.
2. App shows YouTube, TikTok, Instagram, X, and Facebook.
3. Each platform shows one of:
   - `not_configured`
   - `ready_to_connect`
   - `connected`
   - `error`
4. If environment config is missing, the platform is visible but disabled.
5. `sample.env` documents required credentials without containing secrets.

### Connect Account

1. Owner chooses a configured platform.
2. App starts the platform OAuth flow.
3. Platform redirects back to the local callback route.
4. App stores encrypted tokens and account metadata.
5. App marks the platform as connected.

### Create And Publish Post

1. Owner uploads a Short-Form Video.
2. App validates:
   - file is a video
   - duration is no longer than one minute
3. App stores the Source Video locally.
4. Owner enters one Title/Caption.
5. Owner selects configured and connected platforms.
6. Owner confirms the Publish Action.
7. App creates a Post Batch.
8. App creates one Platform Post per selected platform.
9. App queues publish jobs.
10. UI shows per-platform status and in-app Notifications.

### View All Posts

1. Owner opens the dashboard.
2. App lists all Post Batches, including deleted or partially deleted ones.
3. Each Post Batch shows:
   - Source Video preview
   - Title/Caption
   - selected platforms
   - per-platform publish/delete status
   - platform URLs where available
   - visible warnings for failures, unsupported deletion, and manual resolutions

### Retry Failed Platform Post

1. Owner opens a Post Batch with failed Platform Posts.
2. Owner chooses Retry on one failed Platform Post.
3. App queues only that Platform Post.
4. Successful Platform Posts are not repeated.
5. Activity Log records the retry result.

### Delete Post Batch

1. Owner clicks delete on a Post Batch.
2. App asks for confirmation.
3. App marks the Post Batch as `deleting`.
4. App queues deletion jobs for each published Platform Post.
5. Each platform adapter attempts deletion if supported.
6. App records each result independently:
   - `deleted`
   - `delete_failed`
   - `delete_unsupported`
7. App keeps the Post Batch visible in history.
8. Owner can use Manual Resolution for platform posts handled outside the app.

## Platform Adapter Design

Create a common interface:

```ts
type Platform = "youtube" | "tiktok" | "instagram" | "x" | "facebook";

type PlatformCapability = {
  platform: Platform;
  configured: boolean;
  connected: boolean;
  canPublish: boolean;
  canDelete: boolean;
  disabledReason?: string;
};

type PublishInput = {
  sourceVideoPath: string;
  titleCaption: string;
  connectedAccountId: string;
};

type PublishResult = {
  platformPostId: string;
  platformMediaId?: string;
  platformUrl?: string;
};

type DeleteInput = {
  platformPostId: string;
  platformMediaId?: string;
  connectedAccountId: string;
};

type DeleteResult =
  | { status: "deleted" }
  | { status: "unsupported"; reason: string }
  | { status: "failed"; reason: string };

interface PlatformAdapter {
  platform: Platform;
  getCapability(): Promise<PlatformCapability>;
  getOAuthStartUrl(): Promise<string>;
  handleOAuthCallback(input: unknown): Promise<void>;
  publish(input: PublishInput): Promise<PublishResult>;
  delete(input: DeleteInput): Promise<DeleteResult>;
}
```

Adapters should be real integration boundaries. Until credentials exist, they should return `configured: false` and clear disabled reasons.

## Platform Notes

### YouTube

Use YouTube Data API.

Required capabilities:

- Upload video with metadata.
- Delete video by video ID.

Notes:

- The Title/Caption maps to the YouTube title.
- The app does not manage YouTube description.
- YouTube-side defaults may apply outside this app.
- YouTube Shorts behavior depends on YouTube's processing of duration and format.

### TikTok

Use TikTok Content Posting API.

Required capabilities:

- Upload or direct-post Short-Form Video.
- OAuth account authorization.

Notes:

- TikTok app approval/audit may be required for public posting.
- API deletion may be unavailable. If unsupported, mark the Platform Post as `delete_unsupported`.

### Instagram

Use Meta Instagram Graph API / Instagram Platform content publishing.

Required capabilities:

- Publish video/Reels to an Instagram Professional Account.
- Store returned media/container IDs.

Notes:

- Personal Instagram accounts are out of scope.
- Deletion support depends on API capabilities and permissions. Unsupported deletion must be visible.

### Facebook

Use Meta Graph API / Video API for Facebook Pages.

Required capabilities:

- Publish video/Reels to a Facebook Page.
- Delete Page post/video where API permissions allow it.

Notes:

- Personal Facebook profile posting is out of scope.
- Deletion may be permission-restricted. Record the failure reason.

### X

Use X API v2.

Required capabilities:

- Upload media.
- Create a post with uploaded media.
- Delete post by post ID.

Notes:

- Media upload and posting may require paid API access depending on X account tier.
- Store the returned post ID for deletion.

## Environment Variables

Add these to `sample.env`. Do not read real `.env` files.

```env
# App
APP_URL=http://localhost:3000
UPLOAD_DIR=./uploads

# Database
DATABASE_URL=file:./dev.db

# Encryption
TOKEN_ENCRYPTION_KEY=replace_with_32_byte_base64_key

# YouTube / Google
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:3000/api/oauth/google/callback

# TikTok
TIKTOK_CLIENT_KEY=
TIKTOK_CLIENT_SECRET=
TIKTOK_REDIRECT_URI=http://localhost:3000/api/oauth/tiktok/callback

# Meta: Instagram + Facebook
META_APP_ID=
META_APP_SECRET=
META_REDIRECT_URI=http://localhost:3000/api/oauth/meta/callback
META_GRAPH_API_VERSION=v25.0

# X
X_CLIENT_ID=
X_CLIENT_SECRET=
X_REDIRECT_URI=http://localhost:3000/api/oauth/x/callback
```

## Implementation Phases

### Phase 1: Project Setup

- Scaffold Next.js TypeScript app.
- Add Prisma with SQLite.
- Add linting, formatting, and test setup.
- Add `sample.env`.
- Add upload directory handling.

### Phase 2: Data Model

- Create Prisma models:
  - `PostBatch`
  - `PlatformPost`
  - `SourceVideo`
  - `ConnectedAccount`
  - `ActivityLog`
- Add migrations.
- Add status enums.

### Phase 3: App UI

- Build main dashboard.
- Build platform settings page.
- Build create-and-publish page.
- Build all Post Batches list.
- Build Post Batch detail page.
- Build in-app Notification area.
- Build confirmation modal for Deletion Attempts.
- Build Manual Resolution action.

### Phase 4: Local Upload And Validation

- Add video upload endpoint.
- Store Source Videos locally.
- Validate MIME type.
- Validate one-minute maximum duration.
- Store video metadata.
- Show Source Video preview.

### Phase 5: Platform Adapter Framework

- Create adapter interface.
- Implement capability checks for all five platforms.
- Implement not-configured behavior for missing credentials.
- Add OAuth start/callback route structure.
- Add encrypted token storage boundary.

### Phase 6: Job Queue And State Transitions

- Add in-process queue.
- Queue publish jobs per Platform Post.
- Queue deletion jobs per Platform Post.
- Queue retry jobs per Platform Post.
- Record Activity Log entries.
- Update Post Batch aggregate status after each Platform Post changes.

### Phase 7: Real Platform Publishing

Suggested order:

1. YouTube
2. X
3. Facebook
4. Instagram
5. TikTok

Start with YouTube and X because their publish/delete model is the clearest. Platforms that cannot be completed without app review, credentials, or paid access should fail clearly as not configured or not available.

### Phase 8: Deletion And Manual Resolution

- Implement per-platform delete methods where supported.
- Mark unsupported deletion explicitly.
- Keep Post Batches visible after deletion attempts.
- Add Manual Resolution for unsupported or externally handled posts.

### Phase 9: Reliability

- Add retries with backoff for transient platform errors.
- Add safeguards against duplicate publishing.
- Add clear error messages.
- Add status polling or refresh for the dashboard.
- Handle local app restart during queued work as a known v1 limitation.

### Phase 10: Testing

- Unit test adapter capability detection.
- Unit test status aggregation.
- Unit test one-minute video validation.
- Integration test Post Batch creation.
- Integration test Partial Success behavior.
- Integration test Retry behavior.
- Integration test Deletion Attempt and Manual Resolution behavior.
- Use mocked HTTP responses in tests for platform APIs even though production adapters are real.

## Important Product Decisions

- The app is for centralized posting only.
- The app does not generate captions, rewrite text, edit videos, or perform unrelated AI work.
- The Owner controls every Publish Action from the website.
- There is only one Title/Caption field.
- Hashtags are typed into the Title/Caption field.
- Deletion is best-effort and platform-dependent.
- Unsupported deletion should be shown clearly.
- Partial Success is expected and must notify the Owner in-app.
- Real secrets belong only in local `.env` files or deployment secret stores.
- `sample.env` documents required variables without containing secrets.

