import { useGameStore } from '../state/gameStore';
import type { LocaleCode } from '../types';
import { daDK, type Strings } from './da-DK';
import { deDE } from './de-DE';
import { enUS } from './en-US';

export type { Strings };

export const LOCALES: Record<LocaleCode, Strings> = { 'da-DK': daDK, 'en-US': enUS, 'de-DE': deDE };

/** Each language by its own name, so it can be found whatever language is showing. */
export const LANGUAGE_NAMES: Record<LocaleCode, string> = { 'da-DK': 'Dansk', 'en-US': 'English', 'de-DE': 'Deutsch' };

export const getStrings = (): Strings => LOCALES[useGameStore.getState().settings.locale];
export const useStrings = (): Strings => LOCALES[useGameStore((state) => state.settings.locale)];
