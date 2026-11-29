/**
 * FitTogether GSAP Coordination System
 * Safe React 18 integration using gsap.context() with automatic cleanup.
 * Used strategically for complex timelines, coordinated hero sequences, and numeric tweens.
 */

import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { isReducedMotion } from "./animationSystem";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * useGsapContext: Scopes GSAP animations to a container ref and automatically
 * calls ctx.revert() on unmount to prevent React 18 strict mode duplicate
 * instances or memory leaks.
 */
export const useGsapContext = (animationCallback, deps = []) => {
  const containerRef = useRef(null);

  useIsomorphicLayoutEffect(() => {
    if (isReducedMotion() || !containerRef.current) return;

    const ctx = gsap.context(() => {
      animationCallback(gsap, containerRef.current);
    }, containerRef);

    return () => ctx.revert();
  }, deps);

  return containerRef;
};

/**
 * Coordinated Hero Entrance Sequence
 * Coordinates header elements, avatars, badges, and vitals in one crisp timeline.
 */
export const runHeroSequence = (containerEl, selectors = {}) => {
  if (isReducedMotion() || !containerEl) return null;

  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

  if (selectors.avatar) {
    tl.fromTo(
      selectors.avatar,
      { scale: 0.85, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.4)" }
    );
  }

  if (selectors.titles) {
    tl.fromTo(
      selectors.titles,
      { y: 12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.35, stagger: 0.05 },
      "-=0.25"
    );
  }

  if (selectors.badges) {
    tl.fromTo(
      selectors.badges,
      { scale: 0.9, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.3, stagger: 0.04, ease: "back.out(1.2)" },
      "-=0.2"
    );
  }

  if (selectors.actions) {
    tl.fromTo(
      selectors.actions,
      { y: 8, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.25, stagger: 0.04 },
      "-=0.15"
    );
  }

  return tl;
};

/**
 * Numeric Counter Tween using GSAP
 */
export const animateGsapCounter = (targetObj, propertyName, targetVal, options = {}) => {
  if (isReducedMotion()) {
    targetObj[propertyName] = targetVal;
    if (options.onUpdate) options.onUpdate();
    return null;
  }

  return gsap.to(targetObj, {
    [propertyName]: targetVal,
    duration: options.duration || 0.6,
    ease: options.ease || "power2.out",
    onUpdate: options.onUpdate,
    onComplete: options.onComplete,
  });
};

export { gsap };
export default gsap;
