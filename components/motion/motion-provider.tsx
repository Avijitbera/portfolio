"use client";

import Lenis from "lenis";
import { MotionConfig } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

interface LenisContextValue {
  pauseScroll: () => void;
  resumeScroll: () => void;
  scrollToTarget: (target: string | number) => void;
}

const LenisContext = createContext<LenisContextValue>({
  pauseScroll: () => {},
  resumeScroll: () => {},
  scrollToTarget: () => {},
});

export function useLenisControl() {
  return useContext(LenisContext);
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      lenisRef.current?.destroy();
      lenisRef.current = null;
      return;
    }

    const lenis = new Lenis({
      duration: 1.08,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
      prevent: (node) => Boolean(node.closest("dialog, [data-lenis-prevent]")),
    });

    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  const pauseScroll = useCallback(() => {
    lenisRef.current?.stop();
  }, []);

  const resumeScroll = useCallback(() => {
    lenisRef.current?.start();
  }, []);

  const scrollToTarget = useCallback(
    (target: string | number) => {
      if (lenisRef.current && !reducedMotion) {
        lenisRef.current.scrollTo(target, { offset: -72 });
        return;
      }
      if (typeof target === "string") {
        const el = document.querySelector(target);
        el?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
      } else {
        window.scrollTo({
          top: target,
          behavior: reducedMotion ? "auto" : "smooth",
        });
      }
    },
    [reducedMotion],
  );

  return (
    <MotionConfig reducedMotion="user">
      <LenisContext.Provider
        value={{ pauseScroll, resumeScroll, scrollToTarget }}
      >
        {children}
      </LenisContext.Provider>
    </MotionConfig>
  );
}
