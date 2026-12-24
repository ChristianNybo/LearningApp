import { daDK, type Strings } from './da-DK';

export type { Strings };

/** Danish only for now. Locale switching plugs in here in Milestone 3. */
export const getStrings = (): Strings => daDK;
export const useStrings = getStrings;
