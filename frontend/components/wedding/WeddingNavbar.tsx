"use client";

import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { Hearts } from "./Hearts";

interface WeddingNavbarProps {
  brideName?: string;
  groomName?: string;
  hasDetails: boolean;
  hasVenue: boolean;
  hasSchedule: boolean;
  hasGallery?: boolean;
}

export function WeddingNavbar({ brideName, groomName, hasDetails, hasVenue, hasSchedule, hasGallery }: WeddingNavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeLink, setActiveLink] = useState("#home");
  const headerRef = useRef<HTMLElement>(null);
  const brandName = [brideName?.trim(), groomName?.trim()].filter(Boolean).join(" & ") || "Our Wedding";

  useEffect(() => {
    const sections = [
      "home",
      "couple",
      ...(hasDetails ? ["details"] : []),
      ...(hasVenue ? ["venue"] : []),
      ...(hasSchedule ? ["schedule"] : []),
      "rsvp",
    ].flatMap((id) => {
      const section = document.getElementById(id);
      return section ? [section] : [];
    });
    let frame: number | undefined;

    const updateLink = () => {
      if (!sections.length) return;
      // Follow the section near the top of the view, below the sticky navbar.
      const activationLine = (headerRef.current?.getBoundingClientRect().bottom || 0)
        + Math.min(160, window.innerHeight * 0.2);
      let current = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= activationLine) current = section;
      }
      // Short sections near the footer may never reach the activation line.
      if (window.scrollY > 0 && Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 2) {
        current = sections[sections.length - 1];
      }
      setActiveLink(`#${current.id}`);
    };
    const scheduleUpdate = () => {
      if (frame !== undefined) return;
      frame = window.requestAnimationFrame(() => {
        frame = undefined;
        updateLink();
      });
    };

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("hashchange", scheduleUpdate);
    // Re-evaluate after photos load or switching gallery tabs changes the layout.
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleUpdate) : null;
    const site = headerRef.current?.closest("main");
    if (site) resizeObserver?.observe(site);
    if (headerRef.current) resizeObserver?.observe(headerRef.current);
    sections.forEach((section) => resizeObserver?.observe(section));

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("hashchange", scheduleUpdate);
      resizeObserver?.disconnect();
      if (frame !== undefined) window.cancelAnimationFrame(frame);
    };
  }, [hasDetails, hasVenue, hasSchedule]);

  const navLinks = [
    { label: "Home", href: "#home" },
    { label: "Our Story", href: "#couple" },
    ...(hasDetails ? [{ label: "Details", href: "#details" }] : []),
    ...(hasVenue ? [{ label: "Venue", href: "#venue" }] : []),
    ...(hasSchedule ? [{ label: hasGallery ? "Program & Gallery" : "Schedule", href: "#schedule" }] : []),
    { label: "RSVP", href: "#rsvp" },
  ];

  return (
    <header ref={headerRef} className="wedding-nav">
      <div className="wedding-container wedding-nav-inner">
        <a className="wedding-brand" href="#home" onClick={() => setMobileMenuOpen(false)}>
          <Hearts />
          <span>{brandName}</span>
        </a>
        <button
          className="wedding-menu-button"
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-controls="wedding-navigation"
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X /> : <Menu />}
        </button>
        <nav id="wedding-navigation" aria-label="Main navigation" data-open={mobileMenuOpen}>
          {navLinks.map(({ label, href }) => (
            <a
              key={href}
              href={href}
              aria-current={activeLink === href ? "location" : undefined}
              onClick={() => setMobileMenuOpen(false)}
            >
              {label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
