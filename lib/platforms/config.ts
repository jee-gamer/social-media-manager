import type { Platform } from "@prisma/client";

type PlatformConfig = {
  requiredEnv: string[];
  displayName: string;
  canDeleteWhenConfigured: boolean;
};

export const platforms: Platform[] = [
  "youtube",
  "tiktok",
  "instagram",
  "x",
  "facebook"
];

export const platformLabels: Record<Platform, string> = {
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
  x: "X",
  facebook: "Facebook"
};

export const platformConfig: Record<Platform, PlatformConfig> = {
  youtube: {
    displayName: "YouTube",
    requiredEnv: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REDIRECT_URI"],
    canDeleteWhenConfigured: true
  },
  tiktok: {
    displayName: "TikTok",
    requiredEnv: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET", "TIKTOK_REDIRECT_URI"],
    canDeleteWhenConfigured: false
  },
  instagram: {
    displayName: "Instagram",
    requiredEnv: ["META_APP_ID", "META_APP_SECRET", "META_REDIRECT_URI"],
    canDeleteWhenConfigured: false
  },
  x: {
    displayName: "X",
    requiredEnv: ["X_CLIENT_ID", "X_CLIENT_SECRET", "X_REDIRECT_URI"],
    canDeleteWhenConfigured: true
  },
  facebook: {
    displayName: "Facebook",
    requiredEnv: ["META_APP_ID", "META_APP_SECRET", "META_REDIRECT_URI"],
    canDeleteWhenConfigured: true
  }
};

export function getMissingEnv(platform: Platform) {
  return platformConfig[platform].requiredEnv.filter((key) => !process.env[key]);
}
