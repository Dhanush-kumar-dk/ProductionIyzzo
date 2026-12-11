import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

interface ModalProps {
  onClose: () => void;
  children: ReactNode;
  /** id of the element that names the dialog */
  labelledBy?: string;
  /** "center" for dialogs, "right" / "left" for drawers */
  placement?: "center" | "right" | "left";
  className?: string;
}

const PANEL_POSITION = {
  center: "items-center justify-center p-3 sm:p-4",
  right: "justify-end",
  left: "justify-start",
} as const;

const ANIMATION = {
  center: "animate-scale-in",
  right: "h-full animate-slide-in",
  left: "h-full animate-slide-in-left",
} as const;

/**
 * One accessible overlay for every dialog and drawer.
 * Handles what each modal used to re-implement (or forget): portal to <body>,
 * Escape to close, click-outside, body scroll lock, and returning focus to the
 * element that opened it.
 */
export default function Modal({ onClose, children, labelledBy, placement = "center", className = "" }: ModalProps) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Focus the first focusable element (or the panel) so keyboard users land inside.
    const panel = panelRef.current;
    const firstFocusable = panel?.querySelector<HTMLElement>(
      "[autofocus], button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])"
    );
    (firstFocusable ?? panel)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  return createPortal(
    <div className={`fixed inset-0 z-50 flex ${PANEL_POSITION[placement]}`}>
      <div aria-hidden="true" className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`relative outline-none motion-reduce:animate-none ${ANIMATION[placement]} ${className}`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
