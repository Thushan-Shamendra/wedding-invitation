"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

const revealSelector = [
  ".wedding-heading",
  ".wedding-card",
  ".wedding-timeline-event",
  ".wedding-countdown h2",
  ".wedding-countdown .wedding-container > p",
  ".wedding-contact > :is(h2, p)",
  ".wedding-footer > .wedding-container",
].join(", ");

export function WeddingMotion({
  children,
  themeStyle,
  style,
}: {
  children: ReactNode;
  themeStyle: string;
  style: CSSProperties;
}) {
  const siteRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const site = siteRef.current;
    if (!site || !("IntersectionObserver" in window)) return;

    const observed = new WeakSet<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-wedding-revealed", "true");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
    );

    const observeWithin = (root: Element) => {
      const elements = [
        ...(root.matches(revealSelector) ? [root] : []),
        ...root.querySelectorAll(revealSelector),
      ];

      for (const element of elements) {
        // Reveal the contents of the timeline separately from its outer card.
        if (observed.has(element) || element.classList.contains("wedding-timeline")) continue;
        observed.add(element);
        observer.observe(element);
      }
    };

    observeWithin(site);

    // The countdown mounts after its first clock tick. Watch new sections only,
    // so ticking numbers do not trigger repeated scans or animations.
    const sectionsObserver = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element) observeWithin(node);
        }
      }
    });
    sectionsObserver.observe(site, { childList: true });

    return () => {
      observer.disconnect();
      sectionsObserver.disconnect();
    };
  }, []);

  return (
    <main ref={siteRef} className="wedding-site" data-theme={themeStyle} style={style}>
      {children}
    </main>
  );
}
