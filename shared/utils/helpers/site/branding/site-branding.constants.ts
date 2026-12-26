import type { SiteBranding } from "#shared/utils/helpers/site/branding/site-branding.types.ts";

const STAGING_SITE_ENVIRONMENT = "staging";
const STAGING_BLUEPRINT_BLUE = "#082b5e";

const PRODUCTION_SITE_BRANDING = {
  shortName: "Goat It",
  manifestNameSuffix: "",
  manifestId: "/",
  themeColor: "#09090b",
  backgroundColor: "#09090b",
  icon192Path: "/pwa/pwa-192x192.png",
  icon512Path: "/pwa/pwa-512x512.png",
  iconMaskablePath: "/pwa/pwa-512x512-maskable.png",
  appleTouchIconPath: "/pwa/apple-touch-icon.png",
  faviconPath: "/favicon.ico",
  ogImagePath: "/og-image.png",
  ogImageWidth: 1200,
  ogImageHeight: 600,
  ogImageType: "image/png",
} as const satisfies SiteBranding;

const STAGING_SITE_BRANDING = {
  shortName: "Goat It Staging",
  manifestNameSuffix: " (Staging)",
  manifestId: "/?env=staging",
  themeColor: STAGING_BLUEPRINT_BLUE,
  backgroundColor: STAGING_BLUEPRINT_BLUE,
  icon192Path: "/pwa/staging/pwa-192x192.png",
  icon512Path: "/pwa/staging/pwa-512x512.png",
  iconMaskablePath: "/pwa/staging/pwa-512x512-maskable.png",
  appleTouchIconPath: "/pwa/staging/apple-touch-icon.png",
  faviconPath: "/staging/favicon.ico",
  ogImagePath: "/staging/og-image.png",
  ogImageWidth: 1200,
  ogImageHeight: 600,
  ogImageType: "image/png",
} as const satisfies SiteBranding;

export {
  PRODUCTION_SITE_BRANDING,
  STAGING_SITE_BRANDING,
  STAGING_SITE_ENVIRONMENT,
};