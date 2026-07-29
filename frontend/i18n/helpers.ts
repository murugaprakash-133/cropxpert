// i18n/helpers.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import translations, { SupportedLanguages } from "./translations";

let currentLanguage: SupportedLanguages = "en";

export async function getLanguage(): Promise<SupportedLanguages> {
  const lang = await AsyncStorage.getItem("appLanguage");
  if (lang && Object.keys(translations).includes(lang)) {
    currentLanguage = lang as SupportedLanguages;
    return currentLanguage;
  }
  return "en";
}

export async function setLanguage(lang: SupportedLanguages) {
  currentLanguage = lang;
  await AsyncStorage.setItem("appLanguage", lang);
}

export function t(key: string): string {
  const langPack = translations[currentLanguage] ?? translations.en;
  return langPack[key] ?? translations.en[key] ?? key;
}
