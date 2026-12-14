import { createContext, useContext } from "react";

/** Ações do "esqueleto" do app que as páginas podem acionar (abrir menu, sair). */
export const ShellContext = createContext({ openMenu: () => {}, requestLogout: () => {}, bottomNav: false });
export const useShell = () => useContext(ShellContext);
