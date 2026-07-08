import type { Platform } from "@prisma/client";

export type { Platform };

export type PlatformCapability = {
  platform: Platform;
  configured: boolean;
  connected: boolean;
  canPublish: boolean;
  canDelete: boolean;
  disabledReason?: string;
};

export type PublishInput = {
  sourceVideoPath: string;
  titleCaption: string;
  connectedAccountId: string;
};

export type PublishResult = {
  platformPostId: string;
  platformMediaId?: string;
  platformUrl?: string;
};

export type DeleteInput = {
  platformPostId: string;
  platformMediaId?: string | null;
  connectedAccountId: string;
};

export type DeleteResult =
  | { status: "deleted" }
  | { status: "unsupported"; reason: string }
  | { status: "failed"; reason: string };

export interface PlatformAdapter {
  platform: Platform;
  getCapability(): Promise<PlatformCapability>;
  getOAuthStartUrl(): Promise<string>;
  handleOAuthCallback(input: URLSearchParams): Promise<void>;
  publish(input: PublishInput): Promise<PublishResult>;
  delete(input: DeleteInput): Promise<DeleteResult>;
}
