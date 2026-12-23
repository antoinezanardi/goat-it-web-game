<script lang="ts" setup>
import { SITE_NAME } from "#shared/constants/site.constants.ts";

import { APP_TOAST_CONFIG, APP_TOOLTIP_CONFIG } from "@/app.constants";

const questionThemesStore = useQuestionThemesStore();
const { fetchAndStoreQuestionThemes } = questionThemesStore;
const { handleGoatItApiError } = useGoatItApiErrorToast();
const { locale, t } = useI18n();
const route = useRoute();
const { siteBranding } = useRuntimeConfig().public;
const isScriptlessRoute = Boolean(getRouteRules({ path: route.path }).noScripts);

async function fetchQuestionThemes(): Promise<void> {
  const result = await fetchAndStoreQuestionThemes();
  if (!result.ok && result.superseded !== true) {
    handleGoatItApiError(result.error, { title: t("questionThemes.cantFetch"), context: "question-themes" });
  }
}

if (!isScriptlessRoute) {
  await callOnce(fetchQuestionThemes);

  watch(locale, () => {
    void fetchQuestionThemes();
  });
}

useHead({
  link: [
    { rel: "manifest", href: "/manifest.webmanifest" },
    { rel: "icon", href: siteBranding.faviconPath, type: "image/x-icon", sizes: "48x48 32x32" },
    { rel: "apple-touch-icon", href: siteBranding.appleTouchIconPath },
    { rel: "preload", href: "/fonts/Geist/geist-latin.woff2", as: "font", type: "font/woff2", crossorigin: "anonymous" },
  ],
  meta: [
    { name: "theme-color", content: siteBranding.themeColor },
    { name: "mobile-web-app-capable", content: "yes" },
    { name: "apple-mobile-web-app-capable", content: "yes" },
    { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
    { name: "apple-mobile-web-app-title", content: siteBranding.shortName },
    { property: "og:image:type", content: siteBranding.ogImageType },
  ],
});

useSeoMeta({
  ogImage: siteBranding.ogImagePath,
  ogImageWidth: siteBranding.ogImageWidth,
  ogImageHeight: siteBranding.ogImageHeight,
  twitterImage: siteBranding.ogImagePath,
  ogImageAlt: () => t("seo.imageAlt"),
  twitterImageAlt: () => t("seo.imageAlt"),
});

useSchemaOrg([
  defineOrganization({
    name: SITE_NAME,
    description: () => t("seo.home.description"),
    slogan: () => t("home.tagline"),
  }),
  defineWebSite({
    name: SITE_NAME,
    description: () => t("seo.home.description"),
  }),
  defineWebPage({
    inLanguage: () => locale.value,
    primaryImageOfPage: {
      "@type": "ImageObject",
      "url": siteBranding.ogImagePath,
      "width": siteBranding.ogImageWidth,
      "height": siteBranding.ogImageHeight,
    },
  }),
]);
</script>

<template>
  <UApp
    :toaster="APP_TOAST_CONFIG"
    :tooltip="APP_TOOLTIP_CONFIG"
  >
    <UMain>
      <NuxtLayout>
        <NuxtPage/>
      </NuxtLayout>
    </UMain>

    <OfflineStatusIndicator/>

    <ChangelogModal/>
  </UApp>
</template>