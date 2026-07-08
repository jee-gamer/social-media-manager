import type { Platform } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getMissingEnv, platformConfig, platformLabels, platforms } from "./config";
import type {
  DeleteInput,
  DeleteResult,
  PlatformAdapter,
  PlatformCapability,
  PublishInput,
  PublishResult
} from "./types";

class RealPlatformAdapter implements PlatformAdapter {
  constructor(public readonly platform: Platform) {}

  async getCapability(): Promise<PlatformCapability> {
    const missing = getMissingEnv(this.platform);
    const connectedAccount = await prisma.connectedAccount.findUnique({
      where: { platform: this.platform }
    });

    if (missing.length > 0) {
      return {
        platform: this.platform,
        configured: false,
        connected: false,
        canPublish: false,
        canDelete: false,
        disabledReason: `Missing ${missing.join(", ")}`
      };
    }

    if (!connectedAccount) {
      return {
        platform: this.platform,
        configured: true,
        connected: false,
        canPublish: false,
        canDelete: false,
        disabledReason: `${platformLabels[this.platform]} is configured but not connected`
      };
    }

    return {
      platform: this.platform,
      configured: true,
      connected: true,
      canPublish: true,
      canDelete: platformConfig[this.platform].canDeleteWhenConfigured,
      disabledReason: platformConfig[this.platform].canDeleteWhenConfigured
        ? undefined
        : "API deletion is not available for this platform in v1"
    };
  }

  async getOAuthStartUrl(): Promise<string> {
    const missing = getMissingEnv(this.platform);
    if (missing.length > 0) {
      throw new Error(`Cannot connect ${this.platform}; missing ${missing.join(", ")}`);
    }

    throw new Error(
      `${platformLabels[this.platform]} OAuth is wired as a real adapter boundary, but the provider-specific OAuth URL is not implemented yet.`
    );
  }

  async handleOAuthCallback(): Promise<void> {
    throw new Error(
      `${platformLabels[this.platform]} OAuth callback handling is not implemented yet.`
    );
  }

  async publish(input: PublishInput): Promise<PublishResult> {
    void input;
    const capability = await this.getCapability();
    if (!capability.canPublish) {
      throw new Error(capability.disabledReason ?? `${this.platform} is not ready to publish`);
    }

    throw new Error(
      `${platformLabels[this.platform]} publishing needs provider credentials and API-specific implementation.`
    );
  }

  async delete(input: DeleteInput): Promise<DeleteResult> {
    void input;
    const capability = await this.getCapability();
    if (!capability.canDelete) {
      return {
        status: "unsupported",
        reason: capability.disabledReason ?? `${this.platform} deletion is unsupported`
      };
    }

    return {
      status: "failed",
      reason: `${platformLabels[this.platform]} deletion needs provider API-specific implementation.`
    };
  }
}

export const adapters = platforms.reduce(
  (accumulator, platform) => {
    accumulator[platform] = new RealPlatformAdapter(platform);
    return accumulator;
  },
  {} as Record<Platform, PlatformAdapter>
);

export function getAdapter(platform: Platform) {
  return adapters[platform];
}

export async function getPlatformCapabilities() {
  return Promise.all(platforms.map((platform) => adapters[platform].getCapability()));
}
