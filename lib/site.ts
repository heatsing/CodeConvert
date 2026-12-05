export const siteUrl = (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://codeconvert.net").replace(/\/$/, "");

const configuredMeasurementId = process.env.GA_MEASUREMENT_ID ?? process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "G-6NC8K1DFTQ";
export const gaMeasurementId = /^G-[A-Z0-9]+$/.test(configuredMeasurementId) ? configuredMeasurementId : "";

export const siteLogoUrl = `${siteUrl}/codeconvert-logo.png`;

export const siteIconUrl = `${siteUrl}/android-chrome-512x512.png`;

export const siteOpenGraphLocale = "en_US";

export const siteAvailableLanguages = ["English"];
