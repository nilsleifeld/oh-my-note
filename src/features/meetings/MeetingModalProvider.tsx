import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { isTextEntryTarget } from "../blocks/navigation/blockNavigationUtils";

type MeetingModalContextValue = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
};

const MeetingModalContext = createContext<MeetingModalContextValue | null>(
  null,
);

export function MeetingModalProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isOpen || !(event.metaKey || event.ctrlKey)) return;
      if (isTextEntryTarget(event.target)) return;
      if (event.key.toLowerCase() !== "m") return;

      event.preventDefault();
      open();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, open]);

  const value = useMemo(() => ({ isOpen, open, close }), [close, isOpen, open]);

  return (
    <MeetingModalContext.Provider value={value}>
      {children}
    </MeetingModalContext.Provider>
  );
}

export function useMeetingModal(): MeetingModalContextValue {
  const value = useContext(MeetingModalContext);
  if (!value) {
    throw new Error("useMeetingModal must be used within MeetingModalProvider");
  }
  return value;
}
