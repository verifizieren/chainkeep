import { createContext, useContext } from 'react';

export type ScreenName =
  | 'welcome'
  | 'showWords'
  | 'confirmWords'
  | 'restore'
  | 'masterPassword'
  | 'fund'
  | 'unlock'
  | 'vault'
  | 'entry'
  | 'conflict'
  | 'settings'
  | 'addFunds'
  | 'hidden';

export interface Nav {
  go: (screen: ScreenName) => void;
  back: () => void;
}

// The frames page renders screens without a navigator, so the default does nothing.
const NavContext = createContext<Nav>({ go: () => {}, back: () => {} });

export const NavProvider = NavContext.Provider;
export const useNav = (): Nav => useContext(NavContext);
