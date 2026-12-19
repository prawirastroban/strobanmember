import React, { createContext, useContext, useState, ReactNode } from "react";

interface NavbarState {
  headerActions?: ReactNode;
  redHeader?: boolean;
  homeHero?: boolean;
  mobileSearchSlot?: ReactNode;
  hideMobileHeader?: boolean;
}

interface NavbarContextType {
  state: NavbarState;
  setNavbarState: (state: NavbarState) => void;
  clearNavbarState: () => void;
}

const NavbarContext = createContext<NavbarContextType | undefined>(undefined);

export const NavbarProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<NavbarState>({});

  const setNavbarState = (newState: NavbarState) => setState(newState);
  const clearNavbarState = () => setState({});

  return (
    <NavbarContext.Provider value={{ state, setNavbarState, clearNavbarState }}>
      {children}
    </NavbarContext.Provider>
  );
};

export const useNavbar = () => {
  const context = useContext(NavbarContext);
  if (!context) throw new Error("useNavbar must be used within NavbarProvider");
  return context;
};
