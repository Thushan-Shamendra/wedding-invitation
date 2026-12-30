"use client";

import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { getSectionIdFromPathname, scrollToSection, updateSectionUrl } from "@/utils/invitation";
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
  const [activeLink, setActiveLink] = useState("home");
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
      setActiveLink(current.id);
    };
    const scheduleUpdate = () => {
      if (frame !== undefined) return;
      frame = window.requestAnimationFrame(() => {
        frame = undefined;
        updateLink();
      });
    };
    const handleHash = () => {
      const hashId = window.location.hash.replace(/^#/, "");
      if (hashId && sections.some((section) => section.id === hashId)) {
        scrollToSection(hashId, { instant: true, historyMode: "replace" });
      }
      scheduleUpdate();
    };
    const handleInitialLocation = () => {
      const hashId = window.location.hash.replace(/^#/, "");
      if (hashId && sections.some((section) => section.id === hashId)) {
        scrollToSection(hashId, { instant: true, historyMode: "replace" });
        scheduleUpdate();
        return;
      }

      const pathId = getSectionIdFromPathname(window.location.pathname);
      if (pathId && sections.some((section) => section.id === pathId)) {
        if (pathId !== "home") {
          scrollToSection(pathId, { instant: true, historyMode: "none" });
        } else if (window.location.hash) {
          updateSectionUrl("home", "replace");
        }
      } else if (window.location.pathname === "/") {
        updateSectionUrl("home", "replace");
      }
      scheduleUpdate();
    };
    const handlePopState = () => {
      const pathId = getSectionIdFromPathname(window.location.pathname) || "home";
      if (sections.some((section) => section.id === pathId)) {
        scrollToSection(pathId, { historyMode: "none" });
      }
      scheduleUpdate();
    };

    handleInitialLocation();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("hashchange", handleHash);
    window.addEventListener("popstate", handlePopState);
    // Re-evaluate after photos load or switching gallery tabs changes the layout.
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleUpdate) : null;
    const site = headerRef.current?.closest("main");
    if (site) resizeObserver?.observe(site);
    if (headerRef.current) resizeObserver?.observe(headerRef.current);
    sections.forEach((section) => resizeObserver?.observe(section));

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("hashchange", handleHash);
      window.removeEventListener("popstate", handlePopState);
      resizeObserver?.disconnect();
      if (frame !== undefined) window.cancelAnimationFrame(frame);
    };
  }, [hasDetails, hasVenue, hasSchedule]);

  const navLinks = [
    { label: "Home", id: "home" },
    { label: "Our Story", id: "couple" },
    ...(hasDetails ? [{ label: "Details", id: "details" }] : []),
    ...(hasVenue ? [{ label: "Venue", id: "venue" }] : []),
    ...(hasSchedule ? [{ label: hasGallery ? "Program & Gallery" : "Schedule", id: "schedule" }] : []),
    { label: "RSVP", id: "rsvp" },
  ];

  const handleNavigate = (id: string) => {
    setMobileMenuOpen(false);
    scrollToSection(id);
  };

  return (
    <header ref={headerRef} className="wedding-nav">
      <div className="wedding-container wedding-nav-inner">
        <button className="wedding-brand" type="button" onClick={() => handleNavigate("home")}>
          <Hearts />
          <span>{brandName}</span>
        </button>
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
          {navLinks.map(({ label, id }) => (
            <button
              key={id}
              type="button"
              aria-current={activeLink === id ? "location" : undefined}
              onClick={() => handleNavigate(id)}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}
