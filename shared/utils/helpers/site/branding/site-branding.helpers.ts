import {
  PRODUCTION_SITE_BRANDING,
  STAGING_SITE_BRANDING,
  STAGING_SITE_ENVIRONMENT,
} from "#shared/utils/helpers/site/branding/site-branding.constants.ts";
import type { SiteBranding } from "#shared/utils/helpers/site/branding/site-branding.types.ts";

/**
 * Returns the staging branding when the site environment is `staging`, otherwise the production branding.
 *
 * @param siteEnvironment - Resolved site environment (see `resolveSiteEnvironment`).
 */
function resolveSiteBranding(siteEnvironment: string): SiteBranding {
  return siteEnvironment === STAGING_SITE_ENVIRONMENT ? STAGING_SITE_BRANDING : PRODUCTION_SITE_BRANDING;
}

export { resolveSiteBranding };