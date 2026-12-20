import { createTestingPinia } from "@pinia/testing";
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { nextTick } from "vue";

import type { MountSuspendedOptions } from "~~/tests/unit/utils/types/mount.types";
import { mockStore } from "~~/tests/unit/utils/mocks/stores/store.mock";
import { useGoatItApiErrorToastMock } from "~~/tests/unit/setup/nuxt/composables/use-goat-it-api-error-toast.nuxt.unit-setup";
import { getRouteRulesMock } from "~~/tests/unit/setup/nuxt/use-route-rules.nuxt.unit-setup";

import type { SiteBranding } from "#shared/utils/helpers/site/branding/site-branding.types";
import { PRODUCTION_SITE_BRANDING, STAGING_SITE_BRANDING } from "#shared/utils/helpers/site/branding/site-branding.constants";
import App from "@/App.vue";
import { useQuestionThemesStore } from "@/stores/domain/question-theme/question-themes.store";
import { APP_TOAST_CONFIG, APP_TOOLTIP_CONFIG } from "@/app.constants";

describe("App Component", () => {
  let wrapper: VueWrapper;

  async function mountAppComponent(options: MountSuspendedOptions<typeof App> = {}): Promise<VueWrapper> {
    return mountSuspended(App, { shallow: true, ...options });
  }

  beforeEach(async() => {
    useRuntimeConfig().public.siteBranding = PRODUCTION_SITE_BRANDING;
    getRouteRulesMock.instance.mockReturnValue({});
    wrapper = await mountAppComponent({ global: { plugins: [createTestingPinia()] } });
    mockStore(useQuestionThemesStore).fetchAndStoreQuestionThemes.mockResolvedValue({ ok: true, value: [] });
  });

  it("should render App when mounted.", () => {
    expect(wrapper.exists()).toBeTruthy();
  });

  it("should render UApp component when mounted.", () => {
    expect(wrapper.findComponent({ name: "App" }).exists()).toBeTruthy();
  });

  it("should render NuxtPage component when mounted.", () => {
    expect(wrapper.findComponent({ name: "NuxtPage" }).exists()).toBeTruthy();
  });

  it("should render NuxtLayout component when mounted.", () => {
    expect(wrapper.findComponent({ name: "NuxtLayout" }).exists()).toBeTruthy();
  });

  it("should render UMain component when mounted.", () => {
    expect(wrapper.findComponent({ name: "UMain" }).exists()).toBeTruthy();
  });

  describe("Nuxt UI App", () => {
    it.each<[string, typeof APP_TOAST_CONFIG | typeof APP_TOOLTIP_CONFIG]>([
      ["toaster", APP_TOAST_CONFIG],
      ["tooltip", APP_TOOLTIP_CONFIG],
    ])("should pass the %s config prop to the Nuxt UI App component when mounted.", (propertyName, config) => {
      const nuxtUIApp = wrapper.getComponent({ name: "App" });

      expect(nuxtUIApp.props(propertyName)).toStrictEqual(config);
    });
  });

  describe.each([
    { name: "production", branding: PRODUCTION_SITE_BRANDING },
    { name: "staging", branding: STAGING_SITE_BRANDING },
  ])("with the $name branding", ({ branding }) => {
    type AppHeadConfig = {
      link: Record<string, unknown>[];
      meta: Record<string, unknown>[];
    };

    type AppSeoMetaConfig = Record<string, unknown> & { ogImageAlt: () => string; twitterImageAlt: () => string };

    type AppSchemaOrgNode = {
      description?: () => string;
      inLanguage?: () => string;
      name?: string;
      primaryImageOfPage?: { "@type": string; "height": number; "url": string; "width": number };
      slogan?: () => string;
    };

    function getAppHeadConfig(): AppHeadConfig | undefined {
      return vi.mocked(useHead).mock.calls[0]?.[0] as AppHeadConfig | undefined;
    }

    function getAppSeoMetaConfig(): AppSeoMetaConfig {
      return vi.mocked(useSeoMeta).mock.calls[0]?.[0] as AppSeoMetaConfig;
    }

    function getAppSchemaOrgNodes(): AppSchemaOrgNode[] {
      return (vi.mocked(useSchemaOrg).mock.calls[0]?.[0] ?? []) as AppSchemaOrgNode[];
    }

    beforeEach(async() => {
      useRuntimeConfig().public.siteBranding = branding;
      vi.mocked(useHead).mockClear();
      vi.mocked(useSeoMeta).mockClear();
      vi.mocked(useSchemaOrg).mockClear();
      wrapper = await mountAppComponent({ global: { plugins: [createTestingPinia()] } });
    });

    it.each<{ selector: "link" | "meta"; index: number; entry: Record<string, unknown> }>([
      { selector: "link", index: 0, entry: { rel: "manifest", href: "/manifest.webmanifest" } },
      { selector: "link", index: 3, entry: { rel: "preload", href: "/fonts/Geist/geist-latin.woff2", as: "font", type: "font/woff2", crossorigin: "anonymous" } },
      { selector: "meta", index: 1, entry: { name: "mobile-web-app-capable", content: "yes" } },
      { selector: "meta", index: 2, entry: { name: "apple-mobile-web-app-capable", content: "yes" } },
      { selector: "meta", index: 3, entry: { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" } },
    ])("should call useHead with the static $selector entry at index $index when mounted.", ({ selector, index, entry }) => {
      expect(getAppHeadConfig()?.[selector][index]).toStrictEqual(entry);
    });

    it.each<{ selector: "link" | "meta"; index: number; fixed: Record<string, unknown>; valueAttribute: string; brandingKey: keyof SiteBranding }>([
      { selector: "link", index: 1, fixed: { rel: "icon", type: "image/x-icon", sizes: "48x48 32x32" }, valueAttribute: "href", brandingKey: "faviconPath" },
      { selector: "link", index: 2, fixed: { rel: "apple-touch-icon" }, valueAttribute: "href", brandingKey: "appleTouchIconPath" },
      { selector: "meta", index: 0, fixed: { name: "theme-color" }, valueAttribute: "content", brandingKey: "themeColor" },
      { selector: "meta", index: 4, fixed: { name: "apple-mobile-web-app-title" }, valueAttribute: "content", brandingKey: "shortName" },
      { selector: "meta", index: 5, fixed: { property: "og:image:type" }, valueAttribute: "content", brandingKey: "ogImageType" },
    ])("should call useHead with the branded $selector entry at index $index when mounted.", ({ selector, index, fixed, valueAttribute, brandingKey }) => {
      expect(getAppHeadConfig()?.[selector][index]).toStrictEqual({ ...fixed, [valueAttribute]: branding[brandingKey] });
    });

    it.each<{ key: "ogImageAlt" | "twitterImageAlt" }>([
      { key: "ogImageAlt" },
      { key: "twitterImageAlt" },
    ])("should set the $key social image alt with the localized alt when mounted.", ({ key }) => {
      expect(getAppSeoMetaConfig()[key]()).toBe("seo.imageAlt");
    });

    it.each<{ key: string; brandingKey: keyof SiteBranding }>([
      { key: "ogImage", brandingKey: "ogImagePath" },
      { key: "ogImageWidth", brandingKey: "ogImageWidth" },
      { key: "ogImageHeight", brandingKey: "ogImageHeight" },
      { key: "twitterImage", brandingKey: "ogImagePath" },
    ])("should set the $key social image field from the branding when mounted.", ({ key, brandingKey }) => {
      expect(getAppSeoMetaConfig()[key]).toBe(branding[brandingKey]);
    });

    it("should define the WebPage with the branding social image when mounted.", () => {
      expect(getAppSchemaOrgNodes()[2]?.primaryImageOfPage).toStrictEqual({
        "@type": "ImageObject",
        "height": branding.ogImageHeight,
        "url": branding.ogImagePath,
        "width": branding.ogImageWidth,
      });
    });
  });

  describe("useSchemaOrg", () => {
    type AppSchemaOrgNode = {
      description?: () => string;
      inLanguage?: () => string;
      name?: string;
      slogan?: () => string;
    };

    function getAppSchemaOrgNodes(): AppSchemaOrgNode[] {
      return (vi.mocked(useSchemaOrg).mock.calls[0]?.[0] ?? []) as AppSchemaOrgNode[];
    }

    it("should define the Organization identity with the site name when mounted.", () => {
      expect(getAppSchemaOrgNodes()[0]?.name).toBe("Goat It");
    });

    it("should define the Organization identity with the localized description when mounted.", () => {
      expect(getAppSchemaOrgNodes()[0]?.description?.()).toBe("seo.home.description");
    });

    it("should define the Organization identity with the localized slogan when mounted.", () => {
      expect(getAppSchemaOrgNodes()[0]?.slogan?.()).toBe("home.tagline");
    });

    it("should define the WebSite with the site name when mounted.", () => {
      expect(getAppSchemaOrgNodes()[1]?.name).toBe("Goat It");
    });

    it("should define the WebSite with the localized description when mounted.", () => {
      expect(getAppSchemaOrgNodes()[1]?.description?.()).toBe("seo.home.description");
    });

    it("should define the WebPage with the current locale when mounted.", () => {
      expect(getAppSchemaOrgNodes()[2]?.inLanguage?.()).toBe("en");
    });
  });

  it("should refetch the question themes when the locale changes.", async() => {
    const questionThemesStore = mockStore(useQuestionThemesStore);
    const { locale } = useI18n();
    locale.value = "fr";
    await nextTick();

    expect(questionThemesStore.fetchAndStoreQuestionThemes).toHaveBeenCalledExactlyOnceWith();
  });

  it("should show the API error toast when the question themes fetch fails.", async() => {
    const fakeError = new Error("fetch failed");
    mockStore(useQuestionThemesStore).fetchAndStoreQuestionThemes.mockResolvedValue({ ok: false, error: fakeError });
    const { locale } = useI18n();
    locale.value = "fr";
    await nextTick();

    expect(useGoatItApiErrorToastMock.instance.handleGoatItApiError).toHaveBeenCalledExactlyOnceWith(fakeError, { title: "questionThemes.cantFetch", context: "question-themes" });
  });

  it("should not show the API error toast when the question themes fetch is superseded.", async() => {
    mockStore(useQuestionThemesStore).fetchAndStoreQuestionThemes.mockResolvedValue({ ok: false, superseded: true });
    const { locale } = useI18n();
    locale.value = "fr";
    await nextTick();

    expect(useGoatItApiErrorToastMock.instance.handleGoatItApiError).not.toHaveBeenCalled();
  });

  it("should call once the question themes fetch when mounted.", () => {
    expect(vi.mocked(callOnce)).toHaveBeenCalledExactlyOnceWith(expect.any(Function), expect.any(String));
  });

  it("should render the ChangelogModal component when mounted.", () => {
    expect(wrapper.findComponent({ name: "ChangelogModal" }).exists()).toBe(true);
  });

  it("should skip the question themes bootstrap when the route rules disable scripts.", async() => {
    getRouteRulesMock.instance.mockReturnValue({ noScripts: true });
    vi.mocked(callOnce).mockClear();
    wrapper = await mountAppComponent({ global: { plugins: [createTestingPinia()] } });

    expect(vi.mocked(callOnce)).not.toHaveBeenCalled();
  });

  it("should render the OfflineStatusIndicator component when mounted.", () => {
    expect(wrapper.findComponent({ name: "OfflineStatusIndicator" }).exists()).toBe(true);
  });
});