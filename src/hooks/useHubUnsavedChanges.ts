import { useCallback, useContext, useLayoutEffect, useRef } from "react";
import { UNSAFE_NavigationContext } from "react-router-dom";

const WARNING = "You have unsaved profile changes. Leave without saving? Your changes will be lost.";

export function useHubUnsavedChanges(dirty: boolean) {
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const { navigator } = useContext(UNSAFE_NavigationContext);
  const historyIndex = useRef<number | undefined>(window.history.state?.idx);
  const restoring = useRef(false);

  const confirmLeave = useCallback(() => {
    if (!dirtyRef.current) return true;
    if (!window.confirm(WARNING)) return false;
    dirtyRef.current = false;
    return true;
  }, []);

  useLayoutEffect(() => {
    const push = navigator.push;
    const replace = navigator.replace;
    const guardedPush: typeof push = (...args) => { if (confirmLeave()) { push.apply(navigator, args); historyIndex.current = window.history.state?.idx; } };
    const guardedReplace: typeof replace = (...args) => { if (confirmLeave()) { replace.apply(navigator, args); historyIndex.current = window.history.state?.idx; } };
    navigator.push = guardedPush;
    navigator.replace = guardedReplace;

    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const popState = (event: PopStateEvent) => {
      const nextIndex: number | undefined = event.state?.idx;
      const previousIndex = historyIndex.current;
      if (restoring.current) { event.stopImmediatePropagation(); restoring.current = false; historyIndex.current = nextIndex; return; }
      if (!confirmLeave()) {
        if (typeof previousIndex === "number" && typeof nextIndex === "number" && previousIndex !== nextIndex) {
          event.stopImmediatePropagation();
          restoring.current = true;
          window.history.go(previousIndex - nextIndex);
        }
        return;
      }
      historyIndex.current = nextIndex;
    };
    window.addEventListener("beforeunload", beforeUnload);
    window.addEventListener("popstate", popState, true);
    return () => {
      if (navigator.push === guardedPush) navigator.push = push;
      if (navigator.replace === guardedReplace) navigator.replace = replace;
      window.removeEventListener("beforeunload", beforeUnload);
      window.removeEventListener("popstate", popState, true);
    };
  }, [navigator, confirmLeave]);
  return confirmLeave;
}