import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { plainTexts } from "@/i18n";

// LxDateTimePicker's button labels, screen-reader texts and input placeholder default to
// Latvian ("Attīrīt", "dd.mm.gggg.", read from DatePicker-*.js in @dativa-lv/lx-ui), the
// same trap as dataGridTexts.js. locales/*.json's "datePicker" mirrors every key that
// component defines, plus the two placeholders it takes as a separate prop.
export default function useDateTexts() {
  const i18n = useI18n();
  return {
    texts: computed(() => plainTexts("datePicker")),
    placeholderDate: computed(() => i18n.t("datePicker.placeholderDate")),
    placeholderDateTime: computed(() => i18n.t("datePicker.placeholderDateTime")),
  };
}
