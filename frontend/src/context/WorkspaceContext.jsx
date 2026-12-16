import { createContext, useContext } from "react";
import useWorkspaceState from "../hooks/useWorkspaceState.js";
const WorkspaceContext = createContext(null);
export function WorkspaceProvider({ children }) {
  const state = useWorkspaceState();
  return (
    <WorkspaceContext.Provider value={state}>
      {children}
    </WorkspaceContext.Provider>
  );
}
export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context)
    throw new Error("useWorkspace must be used inside WorkspaceProvider.");
  return context;
}
