"use client";

import Navbar from "@/components/Navbar";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  getServerThemeSnapshot,
  getThemeSnapshot,
  setTheme,
  subscribeToTheme,
} from "@/lib/theme";

export default function ThemeNavbar() {
  const pullStartRef = useRef(null);
  const releaseFrameRef = useRef(0);
  const [pull, setPull] = useState({
    x: 0,
    y: 0,
    active: false,
    releasing: false,
  });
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
      const shouldHide =
        window.matchMedia("(max-width: 640px)").matches &&
        scrollProgress >= 0.3;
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

  useEffect(
    () => () => {
      if (releaseFrameRef.current) {
        cancelAnimationFrame(releaseFrameRef.current);
      }
    },
    []
  );

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const nextTheme = theme === "dark" ? "light" : "dark";

  const getPullOffset = (event, start) => {
    const deltaX = Math.max(
      -start.left,
      Math.min(window.innerWidth - start.right, event.clientX - start.x)
    );
    const deltaY = Math.max(
      -start.top,
      Math.min(window.innerHeight - start.bottom, event.clientY - start.y)
    );
    const x = start.offsetX + deltaX;
    const y = start.offsetY + deltaY;
    const distance = Math.hypot(x, y);
    const maxDistance = window.innerWidth * 0.45;
    const scale = distance > maxDistance ? maxDistance / distance : 1;

    return { x: x * scale, y: y * scale };
  };

  const releasePull = (offset) => {
    if (releaseFrameRef.current) {
      cancelAnimationFrame(releaseFrameRef.current);
      releaseFrameRef.current = 0;
    }

    if (
      Math.hypot(offset.x, offset.y) < 5 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setPull({ x: 0, y: 0, active: false, releasing: false });
      return;
    }

    const damping = 3;
    const frequency = 12;
    const springFrequency = Math.sqrt(frequency ** 2 - damping ** 2);
    const startedAt = performance.now();

    setPull({ ...offset, active: false, releasing: true });

    const animate = (timestamp) => {
      const elapsed = (timestamp - startedAt) / 1000;
      const decay = Math.exp(-damping * elapsed);
      const factor =
        decay *
        (Math.cos(springFrequency * elapsed) +
          (damping / springFrequency) * Math.sin(springFrequency * elapsed));
      const x = offset.x * factor;
      const y = offset.y * factor;

      if (elapsed >= 1.8 || Math.hypot(x, y) < 0.35) {
        releaseFrameRef.current = 0;
        setPull({ x: 0, y: 0, active: false, releasing: false });
        return;
      }

      setPull({ x, y, active: false, releasing: true });
      releaseFrameRef.current = requestAnimationFrame(animate);
    };

    releaseFrameRef.current = requestAnimationFrame(animate);
  };

  const startPull = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    if (releaseFrameRef.current) {
      cancelAnimationFrame(releaseFrameRef.current);
      releaseFrameRef.current = 0;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    pullStartRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      offsetX: pull.x,
      offsetY: pull.y,
      left: bounds.left,
      right: bounds.right,
      top: bounds.top,
      bottom: bounds.bottom,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setPull({ ...pull, active: true, releasing: false });
  };

  const movePull = (event) => {
    const start = pullStartRef.current;
    if (!start || start.pointerId !== event.pointerId) return;

    setPull({ ...getPullOffset(event, start), active: true, releasing: false });
  };

  const endPull = (event) => {
    const start = pullStartRef.current;
    if (!start || start.pointerId !== event.pointerId) return;

    const offset = getPullOffset(event, start);
    pullStartRef.current = null;

    const distance = Math.hypot(offset.x, offset.y);
    if (distance >= 50) {
      toggleTheme();
    }

    releasePull(offset);
  };

  const cancelPull = () => {
    pullStartRef.current = null;
    releasePull({ x: pull.x, y: pull.y });
  };

  return (
    <>
      <Navbar theme={theme} onToggleTheme={toggleTheme} />
      <div
        className={`themePullControl${pull.active ? " isPulling" : ""}${
          pull.releasing ? " isReleasing" : ""
        }${pullHidden && !pull.active ? " isHidden" : ""}`}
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
            <span className="themePullLoop" />
            <Image
              src={
                theme === "light"
                  ? "/adarsh-profile-light.png"
                  : "/adarsh-profile.png"
              }
              alt=""
              aria-hidden="true"
              width={150}
              height={150}
              className="themePullPortrait"
            />
          </span>
        </button>
      </div>
    </>
  );
}
