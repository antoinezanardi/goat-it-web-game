/**
 * Environment-specific identity and assets of the installed app and its social previews.
 */
type SiteBranding = {
  /** Installed application short name, also used as the iOS home-screen title. */
  shortName: string;
  /** Suffix appended to the localized manifest name; empty for production. */
  manifestNameSuffix: string;
  /** Manifest identity; distinct values let several environments be installed side by side. */
  manifestId: string;
  /** Browser UI theme color. */
  themeColor: string;
  /** Splash screen background color. */
  backgroundColor: string;
  /** Public path of the 192x192 PNG icon. */
  icon192Path: string;
  /** Public path of the 512x512 PNG icon. */
  icon512Path: string;
  /** Public path of the 512x512 maskable PNG icon. */
  iconMaskablePath: string;
  /** Public path of the 180x180 apple touch icon. */
  appleTouchIconPath: string;
  /** Public path of the favicon. */
  faviconPath: string;
  /** Public path of the Open Graph and Twitter image. */
  ogImagePath: string;
  /** Social image width in pixels. */
  ogImageWidth: number;
  /** Social image height in pixels. */
  ogImageHeight: number;
  /** Social image MIME type. */
  ogImageType: string;
};

export type { SiteBranding };