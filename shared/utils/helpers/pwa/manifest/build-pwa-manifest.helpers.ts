import {
  PWA_MANIFEST_CATEGORIES,
  PWA_MANIFEST_DIR,
  PWA_MANIFEST_DISPLAY,
  PWA_MANIFEST_DISPLAY_OVERRIDE,
  PWA_MANIFEST_ORIENTATION,
  PWA_MANIFEST_SCREENSHOTS,
  PWA_MANIFEST_SCOPE,
  PWA_MANIFEST_SHORTCUT_URL,
  PWA_MANIFEST_START_URL,
} from "#shared/utils/helpers/pwa/manifest/pwa-manifest.constants.ts";
import type { SiteBranding } from "#shared/utils/helpers/site/branding/site-branding.types.ts";
import type { BuildPwaManifestOptions, PwaManifest, PwaManifestIcon } from "#shared/utils/helpers/pwa/manifest/pwa-manifest.types.ts";

function buildPwaManifestIcons(branding: SiteBranding): PwaManifestIcon[] {
  return [
    { src: branding.icon192Path, sizes: "192x192", type: "image/png" },
    { src: branding.icon512Path, sizes: "512x512", type: "image/png" },
    { src: branding.iconMaskablePath, sizes: "512x512", type: "image/png", purpose: "maskable" },
  ];
}

/**
 * Builds the localized web app manifest for the default locale.
 *
 * Runtime locale changes do not rebuild this manifest; it is a build-time artifact.
 */
function buildPwaManifest(options: BuildPwaManifestOptions): PwaManifest {
  const { branding } = options;

  return {
    id: branding.manifestId,
    name: `${options.translations.name}${branding.manifestNameSuffix}`,
    short_name: branding.shortName,
    description: options.translations.description,
    theme_color: branding.themeColor,
    background_color: branding.backgroundColor,
    display: PWA_MANIFEST_DISPLAY,
    display_override: [...PWA_MANIFEST_DISPLAY_OVERRIDE],
    orientation: PWA_MANIFEST_ORIENTATION,
    scope: PWA_MANIFEST_SCOPE,
    start_url: PWA_MANIFEST_START_URL,
    lang: options.locale,
    dir: PWA_MANIFEST_DIR,
    icons: buildPwaManifestIcons(branding),
    screenshots: [...PWA_MANIFEST_SCREENSHOTS],
    shortcuts: [
      {
        name: options.translations.shortcutName,
        short_name: options.translations.shortcutName,
        url: PWA_MANIFEST_SHORTCUT_URL,
        icons: [{ src: branding.icon192Path, sizes: "192x192" }],
      },
    ],
    categories: [...PWA_MANIFEST_CATEGORIES],
  };
}

export { buildPwaManifest };