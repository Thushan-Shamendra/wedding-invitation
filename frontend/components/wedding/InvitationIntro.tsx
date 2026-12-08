"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Wedding } from "@/types";
import { formatWeddingDate } from "@/utils/formatters";
import { DEFAULT_THEME, HEADING_FONT_MAP } from "@/utils/theme";
import styles from "./invitationIntro.module.css";

interface InvitationIntroProps {
  wedding?: Wedding | null;
  ready?: boolean;
  onComplete?: () => void;
}

export function InvitationIntro({ wedding, ready = false, onComplete }: InvitationIntroProps) {
  const [exiting, setExiting] = useState(false);
  const names = [wedding?.brideName?.trim(), wedding?.groomName?.trim()].filter((name): name is string => !!name);
  const initials = names.map((name) => Array.from(name)[0]).join(" & ");
  const date = formatWeddingDate(wedding?.weddingDate);

  useEffect(() => {
    if (!ready || !onComplete) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fade = reducedMotion ? undefined : window.setTimeout(() => setExiting(true), 4400);
    const finish = window.setTimeout(onComplete, 5000);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.repeat || event.isComposing) return;
      event.preventDefault();
      onComplete();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(finish);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [ready, onComplete]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  const theme = {
    "--intro-gold": wedding?.primaryColor || DEFAULT_THEME.primaryColor,
    "--intro-paper": wedding?.backgroundColor || DEFAULT_THEME.backgroundColor,
    "--intro-ink": wedding?.textColor || DEFAULT_THEME.textColor,
    "--intro-serif": HEADING_FONT_MAP[wedding?.headingFont || DEFAULT_THEME.headingFont],
  } as CSSProperties;

  return (
    <section className={styles.intro} data-exiting={exiting} data-ready={ready} style={theme} aria-label="Wedding invitation introduction" aria-busy={!ready} onClick={ready ? onComplete : undefined}>
      <div className={styles.frame} aria-hidden="true" />
      <div className={`${styles.flowers} ${styles.flowersTop}`} aria-hidden="true" />
      <div className={`${styles.flowers} ${styles.flowersBottom}`} aria-hidden="true" />
      <div className={styles.petals} aria-hidden="true">
        {Array.from({ length: 14 }, (_, index) => <span key={index} style={{
          "--petal-left": `${(index * 29 + 7) % 100}%`,
          "--petal-delay": `${index * -0.57}s`,
          "--petal-duration": `${6 + index % 4}s`,
          "--petal-size": `${5 + index % 5}px`,
        } as CSSProperties} />)}
      </div>
      <div className={styles.content}>
        <div className={styles.crest} aria-hidden="true"><span>{initials || "♥"}</span><i /><i /></div>
        <p className={styles.eyebrow}>A celebration of love</p>
        <h1 key={names.join(" & ")} className={styles.names}>
          {names.length ? names.map((name, index) => <span key={index}>
            {index > 0 && <em className={styles.ampersand}>&amp;</em>}{name}
          </span>) : "Your invitation awaits"}
        </h1>
        <div className={styles.flourish} aria-hidden="true"><span />✦<span /></div>
        {date && <p className={styles.date}>{date}</p>}
        <p className={styles.message}>With love, we invite you to share our special day.</p>
      </div>
      <p className={styles.status} role="status">{ready ? "Press Enter or tap anywhere to open" : "Preparing your invitation…"}</p>
      {onComplete && <button type="button" className={styles.skip} disabled={!ready} onClick={(event) => { event.stopPropagation(); onComplete(); }}>Skip intro</button>}
    </section>
  );
}
