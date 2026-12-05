"use client";

import Navbar from "@/components/Navbar";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  getServerThemeSnapshot,
  getThemeSnapshot,
  setTheme,
  subscribeToTheme,
} from "@/lib/theme";

export default function ThemeNavbar() {
  const pullStartRef = useRef(null);
  const [pull, setPull] = useState({ x: 0, y: 0, active: false });
  const [pullHidden, setPullHidden] = useState(false);
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const updatePullVisibility = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const scrollProgress =
        maxScroll > 0 ? window.scrollY / maxScroll : 0;
      const shouldHide = scrollProgress >= 0.3;
      setPullHidden((hidden) => (hidden === shouldHide ? hidden : shouldHide));
    };

    updatePullVisibility();
    window.addEventListener("scroll", updatePullVisibility, { passive: true });
    window.addEventListener("resize", updatePullVisibility);

    return () => {
      window.removeEventListener("scroll", updatePullVisibility);
      window.removeEventListener("resize", updatePullVisibility);
    };
  }, []);

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const nextTheme = theme === "dark" ? "light" : "dark";

  const getPullOffset = (event, start) => {
    const x = Math.max(
      -start.left,
      Math.min(window.innerWidth - start.right, event.clientX - start.x)
    );
    const y = Math.max(
      -start.top,
      Math.min(window.innerHeight - start.bottom, event.clientY - start.y)
    );
    const distance = Math.hypot(x, y);
    const maxDistance = window.innerWidth * 0.45;
    const scale = distance > maxDistance ? maxDistance / distance : 1;

    return { x: x * scale, y: y * scale };
  };

  const startPull = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    pullStartRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: bounds.left,
      right: bounds.right,
      top: bounds.top,
      bottom: bounds.bottom,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setPull({ x: 0, y: 0, active: true });
  };

  const movePull = (event) => {
    const start = pullStartRef.current;
    if (!start || start.pointerId !== event.pointerId) return;

    setPull({ ...getPullOffset(event, start), active: true });
  };

  const endPull = (event) => {
    const start = pullStartRef.current;
    if (!start || start.pointerId !== event.pointerId) return;

    const offset = getPullOffset(event, start);
    pullStartRef.current = null;

    if (Math.hypot(offset.x, offset.y) >= 50) {
      toggleTheme();
    }

    setPull({ x: 0, y: 0, active: false });
  };

  const cancelPull = () => {
    pullStartRef.current = null;
    setPull({ x: 0, y: 0, active: false });
  };

  return (
    <>
      <Navbar theme={theme} onToggleTheme={toggleTheme} />
      <div
        className={`themePullControl${pull.active ? " isPulling" : ""}${
          pullHidden && !pull.active ? " isHidden" : ""
        }`}
        aria-label="Theme control"
      >
        <span className="themePullAnchor" aria-hidden="true" />
        <svg
          className="themePullRope"
          viewBox="0 0 156 174"
          aria-hidden="true"
          focusable="false"
        >
          <line
            x1="144"
            y1="4"
            x2={144 + pull.x}
            y2={138 + pull.y}
          />
        </svg>
        <button
          type="button"
          className="themePullButton"
          aria-label={`Pull to switch to ${nextTheme} mode`}
          title={`Switch to ${nextTheme} mode`}
          onPointerDown={startPull}
          onPointerMove={movePull}
          onPointerUp={endPull}
          onPointerCancel={cancelPull}
          style={{
            transform: `translate3d(${pull.x}px, ${pull.y}px, 0)`,
            "--pull-angle": `${(Math.atan2(-pull.x, 138 + pull.y) * 180) / Math.PI}deg`,
          }}
        >
          <span className="themePullLabel" aria-hidden="true">
            {nextTheme === "light" ? "Light" : "Dark"} ↓
          </span>
          <span className="themePullHandle" aria-hidden="true">
            <span className="themePullGrip" />
          </span>
        </button>
      </div>
    </>
  );
}
