"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { moreLinks } from "@/config/portfolio";

export default function MoreMenu() {
  const menuRef = useRef(null);

  useEffect(() => {
    const closeOnOutsidePointer = (event) => {
      const menu = menuRef.current;
      if (menu?.open && !menu.contains(event.target)) {
        menu.open = false;
      }
    };

    const closeOnEscape = (event) => {
      if (event.key !== "Escape" || !menuRef.current?.open) return;
      menuRef.current.open = false;
      menuRef.current.querySelector("summary")?.focus();
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <details className="heroMoreMenu" ref={menuRef}>
      <summary
        className="heroMoreTrigger"
        aria-label="More"
        title="More"
      >
        <i className="fas fa-bars" aria-hidden="true"></i>
        <i className="fas fa-chevron-down" aria-hidden="true"></i>
      </summary>
      <nav className="heroMoreDropdown" aria-label="More pages">
        {moreLinks.map(({ href, label }) => (
          <Link className="heroMoreLink" href={href} key={href}>
            {label}
          </Link>
        ))}
      </nav>
    </details>
  );
}
