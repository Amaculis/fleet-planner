<script setup>
import { ref, computed, nextTick, onMounted } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import { LxShell, LxTextInput, LxForm, LxRow, LxInfoBox } from "@dativa-lv/lx-ui";
import useAuthStore from "@/stores/auth";
import useErrors from "@/hooks/errors";
import useFormValidation from "@/hooks/formValidation";
import { useLanguageSwitcher } from "@/hooks/language";
import useShellTexts from "@/hooks/shellTexts";
import { APP_CONFIG } from "@/constants";

const i18n = useI18n();
const router = useRouter();
const route = useRoute();
const auth = useAuthStore();
const errors = useErrors();
const languageSwitcher = useLanguageSwitcher();
const shellTexts = useShellTexts();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_ID = "login-email";
const PASSWORD_ID = "login-password";

const email = ref("");
const password = ref("");
const submitting = ref(false);
const errorMessage = ref("");
// Set by api.js when a request found the session expired.
const expired = computed(() => route.query.expired === "1");

const languages = computed(() =>
  APP_CONFIG.supportedLocales.map((id) => ({ id, name: i18n.t(`languages.${id}`) }))
);
const selectedLanguage = computed({
  get: () => languages.value.find((l) => l.id === i18n.locale.value) ?? languages.value[0],
  set: (lang) => languageSwitcher.switchLocale(lang.id),
});

const actionDefinitions = computed(() => [
  { id: "submit", name: i18n.t("login.submit"), kind: "primary", loading: submitting.value },
]);

// Field messages appear on the first attempt and then track the fields live.
const { invalidProps, validate, reset } = useFormValidation(() => {
  const e = {};
  const address = email.value.trim();
  if (!address) e.email = i18n.t("validation.required");
  else if (!EMAIL_PATTERN.test(address)) e.email = i18n.t("validation.invalidEmail");
  if (!password.value) e.password = i18n.t("validation.required");
  return e;
});

// lx-ui loads its inputs lazily, so on first paint the field may not exist yet: retry for
// about a second instead of giving up after one tick.
function focusField(id, retries = 20) {
  nextTick(() => {
    const field = document.getElementById(id);
    if (field) field.focus();
    else if (retries > 0) setTimeout(() => focusField(id, retries - 1), 50);
  });
}

function messageFor(err) {
  if (err.status === 401) return "login.error.invalid";
  if (err.status === 429) return "login.error.tooMany";
  if (err.status === 0) return "errors.noConnection";
  return "login.error.generic";
}

async function submit() {
  if (submitting.value) return;
  errorMessage.value = "";
  if (!validate()) {
    focusField(email.value.trim() && EMAIL_PATTERN.test(email.value.trim()) ? PASSWORD_ID : EMAIL_ID);
    return;
  }
  submitting.value = true;
  try {
    await auth.login(email.value.trim(), password.value);
    router.push(route.query.redirect?.toString() || { name: "dashboard" });
  } catch (error) {
    errorMessage.value = i18n.t(messageFor(errors.get(error)));
    // A wrong password is retyped, never edited: clear it and put the cursor back, without
    // flagging the now-empty field as "required" on top of the server's answer.
    password.value = "";
    reset();
    focusField(PASSWORD_ID);
  } finally {
    submitting.value = false;
  }
}

onMounted(() => focusField(EMAIL_ID));
</script>

<template>
  <LxShell
    mode="cover"
    :route-name="route.name?.toString()"
    :system-name="i18n.t('title.fullName')"
    :system-subheader="i18n.t('login.subtitle')"
    :cover-logo="`${APP_CONFIG.publicUrl}imgs/logo.svg`"
    :cover-image="`${APP_CONFIG.publicUrl}imgs/cover.svg`"
    :cover-image-dark="`${APP_CONFIG.publicUrl}imgs/cover-dark.svg`"
    :texts="shellTexts"
    has-language-picker
    :languages="languages"
    v-model:selected-language="selectedLanguage"
  >
    <template #coverArea>
      <LxForm
        :show-header="false"
        required-mode="required-asterisk"
        :aria-label="i18n.t('login.title')"
        :action-definitions="actionDefinitions"
        @action-click="submit"
      >
        <LxInfoBox v-if="errorMessage" variant="error" :label="errorMessage" />
        <LxInfoBox v-else-if="expired" variant="warning" :label="i18n.t('login.expired')" />
        <LxRow :label="i18n.t('login.email')" required>
          <LxTextInput
            :id="EMAIL_ID"
            v-model="email"
            autocomplete="username"
            inputmode="email"
            v-bind="invalidProps('email')"
            @keyup.enter="submit"
          />
        </LxRow>
        <LxRow :label="i18n.t('login.password')" required>
          <LxTextInput
            :id="PASSWORD_ID"
            v-model="password"
            kind="password"
            autocomplete="current-password"
            v-bind="invalidProps('password')"
            @keyup.enter="submit"
          />
        </LxRow>
        <p class="lx-secondary">{{ i18n.t("login.forgot") }}</p>
      </LxForm>
    </template>
  </LxShell>
</template>
