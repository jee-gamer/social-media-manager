# Social Media Manager

This context describes a single-owner publishing dashboard for managing short-form video posts across social platforms.

## Language

**Owner**:
The single person who operates the app, connects social accounts, publishes posts, and manages post history.
_Avoid_: User, admin, workspace member

**Post Batch**:
One saved publishing action containing one video, one title/caption, and one or more platform destinations.
_Avoid_: List, campaign, post group

**Platform Post**:
The copy of a Post Batch published, or attempted, on one specific social platform account.
_Avoid_: Target, destination, channel item

**Publish Action**:
The Owner's confirmed request to publish a Post Batch immediately to selected platform accounts.
_Avoid_: Draft, scheduled post, campaign launch

**Title/Caption**:
The single text field written once by the Owner and reused as the platform-specific title, caption, or post text.
_Avoid_: Description, separate title, separate caption

**Connected Account**:
The one social account authorized for a supported platform in the app.
_Avoid_: Profile, channel, page, workspace account

**Short-Form Video**:
A video selected by the Owner for publishing that is no longer than one minute.
_Avoid_: Long-form video, episode, livestream

**Deletion Attempt**:
The Owner's request to remove a Post Batch's Platform Posts where each platform allows it, while preserving the batch history and outcome.
_Avoid_: Remove forever, erase history, hard delete

**Partial Success**:
A Post Batch outcome where some Platform Posts complete successfully while others fail or are unsupported, requiring clear notification to the Owner.
_Avoid_: Failed batch, silent failure, all-or-nothing result

**Notification**:
An in-app message or status indicator that tells the Owner about publish and deletion outcomes needing attention.
_Avoid_: Email alert, push notification, external notification

**Retry**:
The Owner's request to publish or delete a failed Platform Post again without repeating successful Platform Posts.
_Avoid_: Republish batch, duplicate publish, start over

**Source Video**:
The uploaded video file retained by the app for previewing the Post Batch and retrying failed Platform Posts.
_Avoid_: Temporary upload, generated asset, platform copy

**Facebook Page**:
The Facebook destination authorized for publishing through Meta's platform APIs.
_Avoid_: Facebook profile, personal timeline

**Instagram Professional Account**:
The Instagram destination authorized for publishing through Meta's platform APIs.
_Avoid_: Personal Instagram account, private Instagram account

**Video Transformation**:
Out-of-scope changes to the Source Video such as trimming, resizing, watermarking, transcoding, or thumbnail generation.
_Avoid_: Automatic editing, content processing, video enhancement

**Manual Resolution**:
The Owner's record that a Platform Post outcome was handled outside the app, such as deleting a post directly on a social platform.
_Avoid_: Hidden fix, automatic success, ignored failure

**Activity Log**:
A visible history of important Post Batch and Platform Post events, including publishing, retries, deletions, failures, and Manual Resolutions.
_Avoid_: Debug log, server log, hidden audit trail
