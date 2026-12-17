import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  AnimatePresence,
  motion,
} from "framer-motion";

import {
  Keyboard,
} from "@capacitor/keyboard";

import type {
  PluginListenerHandle,
} from "@capacitor/core";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  variant?: "sheet" | "center";
  labelledBy?: string;
  dismissible?: boolean;
  keyboardAvoiding?: boolean;
}

const FOCUSABLE_ELEMENTS = [
  "button:not([disabled])",
  "[href]",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/*
 * Keep track of currently mounted Modal instances.
 *
 * This prevents one closing modal from restoring body
 * scrolling while another Modal is still open.
 */
const openModalStack: symbol[] = [];

let savedBodyOverflow = "";

function registerOpenModal(
  modalId: symbol
): void {
  if (openModalStack.length === 0) {
    savedBodyOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";
  }

  openModalStack.push(modalId);
}

function unregisterOpenModal(
  modalId: symbol
): void {
  const index =
    openModalStack.lastIndexOf(
      modalId
    );

  if (index !== -1) {
    openModalStack.splice(
      index,
      1
    );
  }

  if (openModalStack.length === 0) {
    document.body.style.overflow =
      savedBodyOverflow;
  }
}

function isTopModal(
  modalId: symbol
): boolean {
  return (
    openModalStack[
      openModalStack.length - 1
    ] === modalId
  );
}

export function Modal({
  open,
  onClose,
  children,
  variant = "sheet",
  labelledBy,
  dismissible = true,
  keyboardAvoiding = false,
}: ModalProps) {
  const dialogRef =
    useRef<HTMLDivElement | null>(
      null
    );

  /*
   * Keyboard offset used by the modal.
   *
   * Capacitor gives us the native keyboard height.
   * visualViewport gives us the actual visible browser
   * viewport, which is useful as a fallback and can also
   * correct the offset when the viewport changes.
   */
  const [
    keyboardInset,
    setKeyboardInset,
  ] = useState<number>(0);

  const nativeKeyboardHeight =
    useRef<number>(0);

  const viewportKeyboardInset =
    useRef<number>(0);

  const previouslyFocusedElement =
    useRef<HTMLElement | null>(
      null
    );

  const onCloseRef =
    useRef(onClose);

  const dismissibleRef =
    useRef(dismissible);

  const modalInstanceIdRef =
    useRef<symbol>(
      Symbol("modal")
    );

  /*
   * Keep callback refs current without
   * reinstalling listeners whenever the
   * parent renders.
   */
  useEffect(() => {
    onCloseRef.current =
      onClose;
  }, [onClose]);

  useEffect(() => {
    dismissibleRef.current =
      dismissible;
  }, [dismissible]);

  /*
   * Keyboard handling
   *
   * Uses BOTH:
   *
   * 1. Capacitor Keyboard API
   * 2. window.visualViewport
   *
   * This makes the modal work more reliably across
   * Android/iOS WebView and normal browser environments.
   */
  useEffect(() => {
    if (
      !open ||
      !keyboardAvoiding
    ) {
      setKeyboardInset(0);

      nativeKeyboardHeight.current = 0;
      viewportKeyboardInset.current = 0;

      return;
    }

    let showListener:
      | PluginListenerHandle
      | undefined;

    let hideListener:
      | PluginListenerHandle
      | undefined;

    let disposed = false;

    /*
     * --------------------------------------------------
     * Capacitor keyboard
     * --------------------------------------------------
     */
    async function installKeyboardListeners():
      Promise<void> {
      const nextShowListener =
        await Keyboard.addListener(
          "keyboardWillShow",
          (info) => {
            nativeKeyboardHeight.current =
              Math.max(
                0,
                info.keyboardHeight
              );

            updateCombinedKeyboardInset();
          }
        );

      if (disposed) {
        await nextShowListener.remove();
        return;
      }

      showListener =
        nextShowListener;

      const nextHideListener =
        await Keyboard.addListener(
          "keyboardWillHide",
          () => {
            nativeKeyboardHeight.current = 0;

            updateCombinedKeyboardInset();
          }
        );

      if (disposed) {
        await nextHideListener.remove();
        return;
      }

      hideListener =
        nextHideListener;
    }

    /*
     * --------------------------------------------------
     * visualViewport keyboard detection
     * --------------------------------------------------
     */
    const viewport =
      window.visualViewport;

    function updateViewportKeyboardInset():
      void {
      if (!viewport) {
        viewportKeyboardInset.current = 0;
        updateCombinedKeyboardInset();
        return;
      }

      const nextInset =
        Math.max(
          0,
          window.innerHeight -
            (
              viewport.height +
              viewport.offsetTop
            )
        );

      viewportKeyboardInset.current =
        nextInset;

      updateCombinedKeyboardInset();
    }

    /*
     * Use the larger value.
     *
     * On native devices Capacitor normally gives
     * the correct keyboard height.
     *
     * visualViewport can still detect cases where
     * the WebView resizes differently.
     */
    function updateCombinedKeyboardInset():
      void {
      const nextInset =
        Math.max(
          nativeKeyboardHeight.current,
          viewportKeyboardInset.current
        );

      setKeyboardInset(
        nextInset
      );
    }

    if (viewport) {
      updateViewportKeyboardInset();

      viewport.addEventListener(
        "resize",
        updateViewportKeyboardInset
      );

      viewport.addEventListener(
        "scroll",
        updateViewportKeyboardInset
      );
    }

    void installKeyboardListeners();

    return () => {
      disposed = true;

      setKeyboardInset(0);

      nativeKeyboardHeight.current = 0;
      viewportKeyboardInset.current = 0;

      if (showListener) {
        void showListener.remove();
      }

      if (hideListener) {
        void hideListener.remove();
      }

      if (viewport) {
        viewport.removeEventListener(
          "resize",
          updateViewportKeyboardInset
        );

        viewport.removeEventListener(
          "scroll",
          updateViewportKeyboardInset
        );
      }
    };
  }, [
    keyboardAvoiding,
    open,
  ]);

  /*
   * Focus management + modal stack.
   */
  useEffect(() => {
    if (!open) {
      return;
    }

    const modalId =
      modalInstanceIdRef.current;

    const activeElement =
      document.activeElement;

    previouslyFocusedElement.current =
      activeElement instanceof HTMLElement
        ? activeElement
        : null;

    registerOpenModal(
      modalId
    );

    /*
     * Delay focus very slightly so Framer Motion
     * can mount the dialog before searching for
     * focusable elements.
     */
    const focusTimer =
      window.setTimeout(
        () => {
          const dialog =
            dialogRef.current;

          if (!dialog) {
            return;
          }

          const currentActiveElement =
            document.activeElement;

          /*
           * If something inside the dialog already
           * received focus, leave it there.
           */
          if (
            currentActiveElement instanceof
              HTMLElement &&
            dialog.contains(
              currentActiveElement
            )
          ) {
            return;
          }

          const focusableElements =
            Array.from(
              dialog.querySelectorAll<HTMLElement>(
                FOCUSABLE_ELEMENTS
              )
            ).filter(
              (element) =>
                !element.hasAttribute(
                  "disabled"
                ) &&
                element.getAttribute(
                  "aria-hidden"
                ) !== "true" &&
                element.offsetParent !==
                  null &&
                window.getComputedStyle(
                  element
                ).visibility !==
                  "hidden"
            );

          const firstFocusable =
            focusableElements[0];

          if (firstFocusable) {
            firstFocusable.focus({
              preventScroll: true,
            });
          } else {
            dialog.focus({
              preventScroll: true,
            });
          }
        },
        100
      );

    function handleKeyDown(
      event: KeyboardEvent
    ): void {
      /*
       * Only the top-most Modal responds
       * when multiple modals overlap.
       */
      if (
        !isTopModal(
          modalId
        )
      ) {
        return;
      }

      /*
       * ESC
       */
      if (
        event.key ===
        "Escape"
      ) {
        if (
          dismissibleRef.current
        ) {
          event.preventDefault();
          event.stopPropagation();

          onCloseRef.current();
        }

        return;
      }

      /*
       * Focus trapping
       */
      if (
        event.key !== "Tab"
      ) {
        return;
      }

      const dialog =
        dialogRef.current;

      if (!dialog) {
        return;
      }

      const focusableElements =
        Array.from(
          dialog.querySelectorAll<HTMLElement>(
            FOCUSABLE_ELEMENTS
          )
        ).filter(
          (element) =>
            !element.hasAttribute(
              "disabled"
            ) &&
            element.getAttribute(
              "aria-hidden"
            ) !== "true" &&
            element.offsetParent !==
              null &&
            window.getComputedStyle(
              element
            ).visibility !==
              "hidden"
        );

      if (
        focusableElements.length ===
        0
      ) {
        event.preventDefault();

        dialog.focus({
          preventScroll: true,
        });

        return;
      }

      const firstElement =
        focusableElements[0];

      const lastElement =
        focusableElements[
          focusableElements.length -
            1
        ];

      const activeElement =
        document.activeElement;

      if (event.shiftKey) {
        if (
          activeElement ===
            firstElement ||
          !dialog.contains(
            activeElement
          )
        ) {
          event.preventDefault();

          lastElement.focus({
            preventScroll: true,
          });
        }

        return;
      }

      if (
        activeElement ===
          lastElement ||
        !dialog.contains(
          activeElement
        )
      ) {
        event.preventDefault();

        firstElement.focus({
          preventScroll: true,
        });
      }
    }

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.clearTimeout(
        focusTimer
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );

      unregisterOpenModal(
        modalId
      );

      const elementToRestore =
        previouslyFocusedElement.current;

      /*
       * Restore focus after React has completed
       * the modal transition/unmount.
       */
      window.setTimeout(
        () => {
          if (
            !elementToRestore ||
            !document.contains(
              elementToRestore
            )
          ) {
            return;
          }

          /*
           * Don't move focus behind another
           * Modal that is still open.
           */
          if (
            openModalStack.length >
            0
          ) {
            const activeDialogs =
              Array.from(
                document.querySelectorAll<HTMLElement>(
                  '[role="dialog"][aria-modal="true"]'
                )
              );

            const belongsToOpenDialog =
              activeDialogs.some(
                (dialog) =>
                  dialog.contains(
                    elementToRestore
                  )
              );

            if (
              !belongsToOpenDialog
            ) {
              return;
            }
          }

          elementToRestore.focus({
            preventScroll: true,
          });
        },
        0
      );
    };
  }, [open]);

  function handleBackdropClick(): void {
    if (
      !dismissible
    ) {
      return;
    }

    if (
      !isTopModal(
        modalInstanceIdRef.current
      )
    ) {
      return;
    }

    onClose();
  }

  const isSheet =
    variant === "sheet";

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className={`fixed inset-0 z-[70] flex justify-center ${
            isSheet
              ? "items-end"
              : "items-center"
          }`}
          style={{
            paddingBottom:
              keyboardAvoiding && isSheet
                ? keyboardInset
                : 0,

            transition:
              keyboardAvoiding && isSheet
                ? "padding-bottom 160ms ease-out"
                : undefined,
          }}
          initial={{
            opacity: 0,
          }}
          animate={{
            opacity: 1,
          }}
          exit={{
            opacity: 0,
          }}
          transition={{
            duration: 0.2,
          }}
        >
          {/* Backdrop */}
          <motion.button
            type="button"
            aria-label={
              dismissible
                ? "Close dialog"
                : undefined
            }
            tabIndex={-1}
            className="absolute inset-0 bg-black/70 cursor-default"
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            transition={{
              duration: 0.2,
            }}
            onClick={
              handleBackdropClick
            }
          />

          {/* Dialog */}
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={
              labelledBy
            }
            tabIndex={-1}
            className={
              isSheet
                ? "relative z-10 w-full max-w-[430px] rounded-t-3xl bg-[#282828] px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5 shadow-2xl"
                : "relative z-10 mx-5 w-full max-w-sm rounded-2xl bg-[#282828] p-6 shadow-2xl"
            }
            initial={
              isSheet
                ? {
                    opacity: 0,
                    y: "100%",
                  }
                : {
                    opacity: 0,
                    scale: 0.92,
                    y: 12,
                  }
            }
            animate={
              isSheet
                ? {
                    opacity: 1,
                    y: 0,
                  }
                : {
                    opacity: 1,
                    scale: 1,
                    y: 0,
                  }
            }
            exit={
              isSheet
                ? {
                    opacity: 0,
                    y: "100%",
                  }
                : {
                    opacity: 0,
                    scale: 0.92,
                    y: 12,
                  }
            }
            transition={
              isSheet
                ? {
                    type: "spring",
                    damping: 30,
                    stiffness: 320,
                  }
                : {
                    duration: 0.2,
                    ease: [
                      0.22,
                      1,
                      0.36,
                      1,
                    ],
                  }
            }
            onClick={(
              event
            ) => {
              event.stopPropagation();
            }}
          >
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
