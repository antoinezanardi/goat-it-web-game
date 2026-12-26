import { describe, expect, it } from "vitest";

import { PRODUCTION_SITE_BRANDING, STAGING_SITE_BRANDING } from "#shared/utils/helpers/site/branding/site-branding.constants.ts";
import { resolveSiteBranding } from "#shared/utils/helpers/site/branding/site-branding.helpers.ts";

describe(resolveSiteBranding, () => {
  it("should return the staging branding when the site environment is staging.", () => {
    expect(resolveSiteBranding("staging")).toStrictEqual(STAGING_SITE_BRANDING);
  });

  it.each<string>(["production", "development", "", "preview"])("should return the production branding when the site environment is %j.", siteEnvironment => {
    expect(resolveSiteBranding(siteEnvironment)).toStrictEqual(PRODUCTION_SITE_BRANDING);
  });
});