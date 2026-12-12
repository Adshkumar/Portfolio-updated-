"use client";

import { useEffect, useRef, useState } from "react";

export default function ArticleShare({ title, description }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  async function copyLink() {
    const url = window.location.href;

    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = document.createElement("textarea");
      input.value = url;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
    }

    setStatus("Link copied");
    window.setTimeout(() => setStatus(""), 1800);
  }

  async function handleShare() {
    if (window.innerWidth < 768 && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title,
          text: description,
          url: window.location.href,
        });
        setOpen(false);
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }

    setOpen((current) => !current);
  }

  const url = typeof window === "undefined" ? "" : encodeURIComponent(window.location.href);
  const encodedTitle = encodeURIComponent(title);
  const whatsappText = typeof window === "undefined"
    ? ""
    : encodeURIComponent(`${title}\n${window.location.href}`);

  return (
    <div className="articleShare" ref={containerRef}>
      <button
        type="button"
        className="articleShareButton"
        onClick={handleShare}
        aria-label={status || "Share article"}
        title={status || "Share article"}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <i className="fas fa-share-nodes" aria-hidden="true"></i>
        <span className="articleShareButtonLabel" aria-live="polite">
          {status || "Share"}
        </span>
      </button>
      {open && (
        <div className="articleShareMenu" role="menu" aria-label="Share article">
          <a
            href={`https://wa.me/?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            role="menuitem"
          >
            <i className="fab fa-whatsapp" aria-hidden="true"></i>
            WhatsApp
          </a>
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${url}`}
            target="_blank"
            rel="noopener noreferrer"
            role="menuitem"
          >
            <i className="fab fa-linkedin-in" aria-hidden="true"></i>
            LinkedIn
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${url}`}
            target="_blank"
            rel="noopener noreferrer"
            role="menuitem"
          >
            <i className="fab fa-x-twitter" aria-hidden="true"></i>
            X
          </a>
          <button type="button" role="menuitem" onClick={copyLink}>
            <i className="fas fa-link" aria-hidden="true"></i>
            Copy link
          </button>
        </div>
      )}
    </div>
  );
}
