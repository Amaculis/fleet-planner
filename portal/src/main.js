import { createApp } from "vue";
import { createPinia } from "pinia";
import {
  createLx,
  LxShell,
  LxButton,
  LxTextInput,
  LxErrorPage,
  LxAccessibilitySettings,
  LxLoaderView,
  LxInfoBox,
  LxDataGrid,
  LxValuePicker,
  LxDateTimePicker,
  LxToggle,
  LxBadge,
  LxContentSwitcher,
  LxTile,
  LxIcon,
} from "@dativa-lv/lx-ui";

// Reset & fonts (always required).
import "@dativa-lv/lx-ui/dist/styles/lx-reset.css";
import "@dativa-lv/lx-ui/dist/styles/lx-fonts-carbon.css";
// Theme: one product theme + light/dark/contrast utility themes.
import "@dativa-lv/lx-ui/dist/styles/lx-pt-carbon.css";
import "@dativa-lv/lx-ui/dist/styles/lx-ut-carbon-light.css";
import "@dativa-lv/lx-ui/dist/styles/lx-ut-carbon-dark.css";
import "@dativa-lv/lx-ui/dist/styles/lx-ut-carbon-contrast.css";
// Components this app actually uses ("only import what you need" — but every
// component actually used, checked here by cross-referencing each component's real
// CSS class names, from its own source, against which .css file defines them; see
// the conversation history for the audit that found the gaps this list used to have).
import "@dativa-lv/lx-ui/dist/styles/lx-shell-grid.css"; // LxShell, LxWidget
import "@dativa-lv/lx-ui/dist/styles/lx-buttons.css"; // LxButton, LxErrorPage's actions
import "@dativa-lv/lx-ui/dist/styles/lx-inputs.css"; // LxTextInput, LxNumberInput, LxTextArea
import "@dativa-lv/lx-ui/dist/styles/lx-forms.css"; // LxSection, LxRow
import "@dativa-lv/lx-ui/dist/styles/lx-forms-grid.css";
import "@dativa-lv/lx-ui/dist/styles/lx-notifications.css"; // LxShell's alert/toast panel
import "@dativa-lv/lx-ui/dist/styles/lx-loaders.css"; // LxLoaderView
import "@dativa-lv/lx-ui/dist/styles/lx-data-grid.css"; // LxDataGrid
import "@dativa-lv/lx-ui/dist/styles/lx-toolbars.css"; // LxDataGrid toolbar (search + actions row)
import "@dativa-lv/lx-ui/dist/styles/lx-value-pickers.css"; // LxValuePicker
import "@dativa-lv/lx-ui/dist/styles/lx-date-pickers.css"; // LxDateTimePicker
import "@dativa-lv/lx-ui/dist/styles/lx-toggles.css"; // LxToggle
import "@dativa-lv/lx-ui/dist/styles/lx-badges.css"; // LxBadge
import "@dativa-lv/lx-ui/dist/styles/lx-state-displays.css"; // LxStateDisplay (trip/payment status)
import "@dativa-lv/lx-ui/dist/styles/lx-info-boxes.css"; // LxInfoBox — distinct from lx-notifications.css
import "@dativa-lv/lx-ui/dist/styles/lx-expanders.css"; // LxAccessibilitySettings
import "@dativa-lv/lx-ui/dist/styles/lx-stack.css"; // LxAccessibilitySettings' internal LxStack
import "@dativa-lv/lx-ui/dist/styles/lx-content-switchers.css"; // LxContentSwitcher (Timeline view mode)
import "@dativa-lv/lx-ui/dist/styles/lx-lists.css"; // LxTile (Dashboard)
import "@dativa-lv/lx-ui/dist/styles/lx-popovers.css"; // LxValuePicker's dropdown variant and
// LxAccessibilitySettings' theme picker both load from the same DropDownMenu chunk (confirmed
// via dativa-lv-lx-ui.esm.js: LxValuePicker = import("./DropDownMenu-*.js").then(e =>
// e.ValuePicker_exports)) and its popover panel (.lx-dropdown-panel etc.) is defined here, not
// in lx-value-pickers.css — without it the panel renders unstyled/unsized ("big logo" bug).
import "@dativa-lv/lx-ui/dist/styles/lx-data-visualizer.css"; // LxDataVisualizer (Statistics)
import "@dativa-lv/lx-ui/dist/styles/lx-modals.css"; // LxModalForm (user password reset)
import "@/assets/styles.css"; // the few overrides lx-ui needs

import App from "@/App.vue";
import router from "@/router";
import events from "@/router/events";
import i18n, { lxComponentTexts } from "@/i18n";
import { APP_CONFIG, APP_VERSION } from "@/constants";
import registerServiceWorker from "@/pwa/register";

// lxVersionCheckUtils compares globalThis.config.version with /app/version.json (see
// layouts/MainLayout.vue). This app has no window.config <script> (the CSP forbids
// inline scripts - see constants.js), so the two fields it reads are set here.
globalThis.config = { ...(globalThis.config ?? {}), version: APP_VERSION, environment: APP_CONFIG.environment };

const app = createApp(App);

// Demo mode's mock API must be attached before app.use(router) below, not just
// before app.mount() — vue-router's install() (triggered by app.use(router))
// synchronously kicks off the router's *first* navigation itself, which runs the
// beforeEach guard (router/events.js) and its real GET /auth/me, well before
// app.mount() ever runs. An async IIFE wrapping everything from here down, rather
// than top-level await: this build's target (es2020, set above for other
// reasons) doesn't support top-level await, and esbuild only tolerates it with a
// warning, not silently. Dynamic import so the real build (the one the Go server
// embeds) never fetches this chunk at all.
(async () => {
  if (APP_CONFIG.demo) {
    const { installDemoApi } = await import("@/demo/mockApi");
    installDemoApi();
  }

  app.use(createPinia());
  events(router);
  app.use(router);
  app.use(i18n);

  // No authUrl/authClientId: this app has no external OIDC provider (see
  // stores/auth.js) — createLx is used only for its UI plumbing (icons, locale,
  // first-day-of-week, component preloading, chunk base URL). Same option shape
  // verified against source for the calendar island (see docs/lx-ui-integration.md
  // and web/vue/main.js) — systemId/authXxx from the skill's example are dropped
  // because they were never verified and aren't needed without their auth module.
  app.use(createLx, {
    // Key is `locale.locale`, not `locale.tag` — LxDateTimePicker reads
    // `getGlobals().locale?.locale` (verified against the installed
    // DateTimePicker chunk); `tag` was silently ignored and the picker fell back
    // to its hardcoded "lv-LV" default regardless of APP_CONFIG.defaultLocale.
    // The language the app starts in (saved choice or browser language, see
    // i18n/index.js). LX UI fixes this at install time; switching language later
    // does not re-localize date pickers.
    locale: {
      locale: i18n.global.locale.value,
      firstDayOfTheWeek: 1,
      // lx-ui's default masks are Latvian ("dd.MM.yyyy." with a trailing dot). One
      // locale-independent format, matching the placeholders in locales/*.json.
      masks: {
        input: "dd.MM.yyyy",
        inputDateTime24hr: "dd.MM.yyyy HH:mm",
        inputDateTimeFull24hr: "dd.MM.yyyy HH:mm:ss",
      },
    },
    texts: lxComponentTexts(),
    preload: {
      components: [
        LxShell, LxButton, LxTextInput, LxErrorPage, LxAccessibilitySettings, LxLoaderView, LxInfoBox,
        LxDataGrid, LxValuePicker, LxDateTimePicker, LxToggle, LxBadge, LxContentSwitcher, LxTile, LxIcon,
      ],
    },
    publicUrl: window.location.origin + APP_CONFIG.publicUrl,
    environment: APP_CONFIG.environment,
  });

  app.mount("#app");
  registerServiceWorker(APP_CONFIG);
})();
