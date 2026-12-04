import { createI18n } from "vue-i18n";
import en from "@/locales/en.json";
import lv from "@/locales/lv.json";
import ru from "@/locales/ru.json";
import { APP_CONFIG } from "@/constants";
import { initialLocale } from "@/i18n/locale";

export { initialLocale };

const locale = initialLocale();
if (typeof document !== "undefined") document.documentElement.lang = locale;

const i18n = createI18n({
  locale,
  fallbackLocale: APP_CONFIG.fallbackLocale,
  legacy: false,
  messages: { en, lv, ru },
});

export default i18n;

// The messages under `group` ("datePicker", "lxComponents.icon", ...) as an object of plain,
// already-translated strings in the current language — the shape a component's `texts`
// prop wants. (vue-i18n's tm() hands back its compiled messages, which lx-ui ignored
// for some components, leaving their Latvian defaults in place.)
export function plainTexts(group) {
  const { t, getLocaleMessage, locale } = i18n.global;
  const walk = (node, path) =>
    Object.fromEntries(
      Object.entries(node ?? {}).map(([key, value]) => [
        key,
        value !== null && typeof value === "object" ? walk(value, `${path}.${key}`) : t(`${path}.${key}`),
      ])
    );
  const tree = group.split(".").reduce((node, key) => node?.[key], getLocaleMessage(locale.value));
  return walk(tree, group);
}

// Texts LX UI shows by itself, outside any component's `texts` prop. LX UI only knows
// Latvian, so each component that looks its texts up by name gets them here: passed to
// createLx (main.js) and again on every language switch (hooks/language.js). Components
// that only read their `texts` prop (LxNumberInput, the date picker) are fed where they
// are used instead.
export function lxComponentTexts() {
  const { t } = i18n.global;
  return {
    LxDynamicImport: { offline: t("lxDynamicImport.offline"), loadFailed: t("lxDynamicImport.loadFailed") },
    LxIcon: plainTexts("lxComponents.icon"),
    LxTextInput: plainTexts("lxComponents.textInput"),
    LxToggle: plainTexts("lxComponents.toggle"),
    LxSection: plainTexts("lxComponents.section"),
    LxToolbar: plainTexts("lxComponents.toolbar"),
    LxExpander: plainTexts("lxComponents.expander"),
    LxList: plainTexts("lxComponents.overflowMenu"),
    LxListItem: plainTexts("lxComponents.overflowMenu"),
    LxEmptyState: plainTexts("lxComponents.overflowMenu"),
    LxAccessibilitySettings: plainTexts("shell.accessibilitySettings"),
  };
}
