"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle, Calendar, CalendarCheck2, Check, CheckCircle2,
  Edit3, Heart, MessageCircle, MessageSquare, Users, Utensils, XCircle,
} from "lucide-react";
import { guestService } from "@/services/guestService";
import { rsvpService } from "@/services/rsvpService";
import { weddingService } from "@/services/weddingService";
import { PublicGuestInvitation, PublicRSVP, Wedding } from "@/types";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Toast } from "@/components/ui/Toast";
import { MusicPlayer } from "@/components/wedding/MusicPlayer";
import { DEFAULT_THEME, HEADING_FONT_MAP, BODY_FONT_MAP, ThemeStyle } from "@/utils/theme";
import { getInvitationUrl, getWeddingPath } from "@/utils/invitation";
import styles from "./invitation.module.css";

function InvitationFrame({ children, style }: {
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <main className={styles.stage} style={style}>
      <div className={styles.ambientTop} aria-hidden="true" />
      <div className={styles.ambientBottom} aria-hidden="true" />
      <article className={styles.card}>
        <div className={styles.topLeft} aria-hidden="true" />
        <div className={styles.topRight} aria-hidden="true" />
        <div className={styles.bottomLeft} aria-hidden="true" />
        <div className={styles.bottomRight} aria-hidden="true" />
        <div className={styles.topArch} aria-hidden="true" />
        <div className={styles.bottomArch} aria-hidden="true" />
        <div className={styles.content}>{children}</div>
      </article>
    </main>
  );
}

function RingsCrest() {
  return (
    <svg className={styles.crest} viewBox="0 0 120 82" fill="none" aria-hidden="true">
      <path d="M60 17c-12-7-4-15 0-9 4-6 12 2 0 9Z" fill="currentColor" />
      <g stroke="currentColor" strokeWidth="1.8">
        <circle cx="51" cy="43" r="16" />
        <circle cx="70" cy="43" r="16" />
        <path d="M31 70C15 62 10 46 15 28M89 70c16-8 21-24 16-42" />
      </g>
      <g fill="currentColor">
        <ellipse cx="15" cy="32" rx="2.4" ry="5" transform="rotate(-20 15 32)" />
        <ellipse cx="12" cy="44" rx="2.4" ry="5" transform="rotate(-38 12 44)" />
        <ellipse cx="22" cy="40" rx="2.4" ry="5" transform="rotate(25 22 40)" />
        <ellipse cx="17" cy="56" rx="2.4" ry="5" transform="rotate(-52 17 56)" />
        <ellipse cx="26" cy="52" rx="2.4" ry="5" transform="rotate(25 26 52)" />
        <ellipse cx="27" cy="66" rx="2.4" ry="5" transform="rotate(-65 27 66)" />
        <ellipse cx="105" cy="32" rx="2.4" ry="5" transform="rotate(20 105 32)" />
        <ellipse cx="108" cy="44" rx="2.4" ry="5" transform="rotate(38 108 44)" />
        <ellipse cx="98" cy="40" rx="2.4" ry="5" transform="rotate(-25 98 40)" />
        <ellipse cx="103" cy="56" rx="2.4" ry="5" transform="rotate(52 103 56)" />
        <ellipse cx="94" cy="52" rx="2.4" ry="5" transform="rotate(-25 94 52)" />
        <ellipse cx="93" cy="66" rx="2.4" ry="5" transform="rotate(65 93 66)" />
      </g>
    </svg>
  );
}

function BotanicalFlourish() {
  return (
    <svg className={styles.flourish} viewBox="0 0 90 28" fill="none" aria-hidden="true">
      <path d="M9 23C31 24 48 8 79 7" stroke="currentColor" strokeWidth="1.3" />
      <g fill="currentColor">
        <ellipse cx="27" cy="15" rx="2.5" ry="7" transform="rotate(24 27 15)" />
        <ellipse cx="39" cy="9" rx="2.5" ry="7" transform="rotate(34 39 9)" />
        <ellipse cx="52" cy="6" rx="2.3" ry="6" transform="rotate(46 52 6)" />
        <ellipse cx="65" cy="5" rx="2.2" ry="5" transform="rotate(55 65 5)" />
        <ellipse cx="37" cy="21" rx="2.5" ry="7" transform="rotate(-62 37 21)" />
        <ellipse cx="51" cy="16" rx="2.5" ry="7" transform="rotate(-65 51 16)" />
        <ellipse cx="66" cy="13" rx="2.3" ry="6" transform="rotate(-70 66 13)" />
        <ellipse cx="79" cy="7" rx="2" ry="4" transform="rotate(82 79 7)" />
      </g>
    </svg>
  );
}

export default function PublicInvitationPage() {
  const params = useParams();
  const token = params?.token as string;
  const [loading, setLoading] = useState(true);
  const [guest, setGuest] = useState<PublicGuestInvitation | null>(null);
  const [wedding, setWedding] = useState<Wedding | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [attendanceStatus, setAttendanceStatus] = useState<"attending" | "declined">("attending");
  const [numberOfGuests, setNumberOfGuests] = useState(1);
  const [mealPreference, setMealPreference] = useState("Standard");
  const [customMeal, setCustomMeal] = useState("");
  const [message, setMessage] = useState("");
  const [hasPreviousRsvp, setHasPreviousRsvp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [submittedData, setSubmittedData] = useState<PublicRSVP | null>(null);
  const [toast, setToast] = useState<{
    show: boolean;
    message: string;
    type: "success" | "error" | "info";
  }>({ show: false, message: "", type: "info" });

  useEffect(() => {
    if (!token) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    const fetchInvitationAndRsvp = async () => {
      try {
        setLoading(true);
        const [guestData, rsvpData, weddingData] = await Promise.all([
          guestService.getGuestByInvitationToken(token),
          rsvpService.getRSVPByInvitationToken(token).catch(() => null),
          weddingService.getWeddingDetails().catch(() => null),
        ]);
        setGuest(guestData);
        if (weddingData) setWedding(weddingData);
        if (rsvpData) {
          setHasPreviousRsvp(true);
          setAttendanceStatus(rsvpData.attendanceStatus);
          setNumberOfGuests(rsvpData.numberOfGuests || 1);
          setMessage(rsvpData.message || "");
          const standardMeals = ["Standard", "Vegetarian", "Vegan", "Halal", "Gluten-Free"];
          if (rsvpData.mealPreference && standardMeals.includes(rsvpData.mealPreference)) {
            setMealPreference(rsvpData.mealPreference);
          } else if (rsvpData.mealPreference) {
            setMealPreference("Other");
            setCustomMeal(rsvpData.mealPreference);
          } else {
            setMealPreference("Standard");
          }
          setSubmittedData(rsvpData);
        }
      } catch (err) {
        console.error("Failed to load invitation or RSVP:", err);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };
    fetchInvitationAndRsvp();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guest) return;
    try {
      setSubmitting(true);
      const finalMealPreference = attendanceStatus === "attending"
        ? mealPreference === "Other" ? customMeal.trim() || "Other" : mealPreference
        : "";
      const res = await rsvpService.submitRSVP(token, {
        attendanceStatus,
        numberOfGuests: attendanceStatus === "attending" ? numberOfGuests : 0,
        mealPreference: finalMealPreference,
        message: message.trim(),
      });
      setSubmittedData(res.data);
      setHasPreviousRsvp(true);
      setSubmittedSuccess(true);
      setToast({ show: true, message: res.message || "Your RSVP has been submitted successfully!", type: "success" });
    } catch (err: unknown) {
      console.error("Failed to submit RSVP:", err);
      setToast({
        show: true,
        message: err instanceof Error ? err.message : "Failed to submit your RSVP. Please try again.",
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <InvitationFrame>
        <div className={styles.emptyState} role="status">
          <RingsCrest />
          <span className={styles.spinner} />
          <p className={styles.eyebrow}>Opening your invitation</p>
        </div>
      </InvitationFrame>
    );
  }

  const invitationsUnavailable = wedding && (
    wedding.personalInvitationEnabled === false || wedding.personalizedInvitationsEnabled === false
  );
  if (invitationsUnavailable || notFound || !guest) {
    return (
      <InvitationFrame>
        <div className={styles.emptyState}>
          <RingsCrest />
          <AlertCircle className={styles.stateIcon} />
          <h1>{invitationsUnavailable ? "Personal Invitations Unavailable" : "Invitation Not Found"}</h1>
          <p>{invitationsUnavailable
            ? "Personal invitations are currently unavailable. Please check back later or contact the couple directly."
            : "The invitation link may be invalid or no longer available."}</p>
          <Link href="/" className={styles.outlineButton}>Go to Wedding Home</Link>
        </div>
      </InvitationFrame>
    );
  }

  const guestCountOptions = Array.from({ length: guest.maximumGuests }, (_, i) => ({
    label: `${i + 1} Guest${i + 1 > 1 ? "s" : ""}${guest.maximumGuests === 1 ? " (Solo Invitation)" : ""}`,
    value: String(i + 1),
  }));
  const greetingTemplate = wedding?.personalGuestGreeting?.trim() || "Dear {{guestName}},";
  const displayedGreeting = greetingTemplate.replace(/\{\{\s*guestName\s*\}\}/g, guest.name);
  const displayedHeading = wedding?.invitationHeading?.trim() || "We're Getting Married";
  const displayedMessage = wedding?.invitationMessage?.trim()
    || "We warmly invite you to celebrate our special day with us, as we begin a new chapter together.";
  const bName = wedding?.brideName?.trim();
  const gName = wedding?.groomName?.trim();
  const coupleNames = bName && gName ? `${bName} & ${gName}` : bName || gName || "";
  const displayedFooterMessage = wedding?.footerMessage?.trim() || "";
  const date = wedding?.weddingDate ? new Date(wedding.weddingDate) : null;
  const formattedDate = date && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date)
    : wedding?.weddingDate;
  const theme = {
    primaryColor: wedding?.primaryColor || DEFAULT_THEME.primaryColor,
    secondaryColor: wedding?.secondaryColor || DEFAULT_THEME.secondaryColor,
    backgroundColor: wedding?.backgroundColor || DEFAULT_THEME.backgroundColor,
    textColor: wedding?.textColor || DEFAULT_THEME.textColor,
    headingFont: wedding?.headingFont || DEFAULT_THEME.headingFont,
    bodyFont: wedding?.bodyFont || DEFAULT_THEME.bodyFont,
    themeStyle: (wedding?.themeStyle as ThemeStyle) || DEFAULT_THEME.themeStyle,
  };
  const invitationStyle = {
    "--invite-accent": theme.primaryColor,
    "--invite-secondary": theme.secondaryColor,
    "--invite-background": theme.backgroundColor,
    "--invite-ink": theme.textColor,
    "--invite-heading": HEADING_FONT_MAP[theme.headingFont] || "Georgia, serif",
    "--invite-body": BODY_FONT_MAP[theme.bodyFont] || "sans-serif",
  } as React.CSSProperties;

  const handleWhatsAppShare = () => {
    const coupleText = coupleNames ? `${coupleNames}'s` : "our";
    const text = `You're invited to ${coupleText} wedding 💍\n\nView your personal invitation:\n${getInvitationUrl(token)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <InvitationFrame style={invitationStyle}>
      <header className={styles.header}>
        <RingsCrest />
        <p className={styles.eyebrow}>{displayedHeading}</p>
        <h1>{displayedGreeting}</h1>
        {(coupleNames || formattedDate) && (
          <div className={styles.coupleDetails}>
            {coupleNames && <p>{coupleNames}</p>}
            {formattedDate && <span><Calendar aria-hidden="true" /><time dateTime={wedding?.weddingDate}>{formattedDate}</time></span>}
          </div>
        )}
        <p className={styles.invitationMessage}>{displayedMessage}</p>
        {guest.personalMessage && (
          <aside className={styles.personalNote}>
            <span>A personal note from the couple</span>
            <p>{guest.personalMessage}</p>
          </aside>
        )}
        <div className={styles.heartDivider} aria-hidden="true"><Heart /></div>
        <div className={styles.allowance}>
          <Users aria-hidden="true" />
          <span>Invitation Allowance: <strong>Up to {guest.maximumGuests} Guest{guest.maximumGuests > 1 ? "s" : ""}</strong></span>
        </div>
        {displayedFooterMessage && <p className={styles.closing}>{displayedFooterMessage}</p>}
      </header>

      {wedding?.rsvpEnabled === false ? (
        <section className={styles.responseState}>
          <Calendar className={styles.stateIcon} aria-hidden="true" />
          <h2>RSVP Is Currently Unavailable</h2>
          <p>Online RSVP submissions are currently closed for this celebration. For any questions or updates, please reach out to the couple directly.</p>
        </section>
      ) : submittedSuccess && submittedData ? (
        <section className={styles.responseState} aria-live="polite">
          <span className={styles.successIcon}><Check aria-hidden="true" /></span>
          <h2>Thank You, {guest.name}!</h2>
          <p>{submittedData.attendanceStatus === "attending"
            ? `We are thrilled to celebrate our special day with you! Your RSVP is confirmed for ${submittedData.numberOfGuests} guest${submittedData.numberOfGuests > 1 ? "s" : ""}.`
            : "Thank you for letting us know. You will be dearly missed on our special day."}</p>
          <dl className={styles.responseSummary}>
            <div><dt>Attendance</dt><dd className={styles.capitalize}>{submittedData.attendanceStatus}</dd></div>
            {submittedData.attendanceStatus === "attending" && <>
              <div><dt>Guests</dt><dd>{submittedData.numberOfGuests}</dd></div>
              {submittedData.mealPreference && <div><dt>Meal preference</dt><dd>{submittedData.mealPreference}</dd></div>}
            </>}
            {submittedData.message && <div className={styles.summaryMessage}><dt>Your note</dt><dd>{submittedData.message}</dd></div>}
          </dl>
          <button type="button" onClick={() => setSubmittedSuccess(false)} className={styles.outlineButton}>
            <Edit3 aria-hidden="true" />Edit Your Response
          </button>
        </section>
      ) : (
        <form onSubmit={handleSubmit} className={styles.form} aria-label="Wedding RSVP">
          <div className={styles.formHeading}>
            <BotanicalFlourish />
            <h2>Will You Join Us?</h2>
            <p>Kindly let us know if you’ll be joining us for the celebration.</p>
          </div>

          {hasPreviousRsvp && <div className={styles.previousResponse}>
            <CalendarCheck2 aria-hidden="true" />
            <p>Your RSVP has been recorded. You can change your choices below and select <strong>Update RSVP</strong>.</p>
          </div>}

          <fieldset className={styles.attendance}>
            <legend className={styles.sectionLabel}>Attendance Confirmation</legend>
            <div className={styles.attendanceChoices}>
              <button type="button" aria-pressed={attendanceStatus === "attending"}
                onClick={() => setAttendanceStatus("attending")} className={styles.attendanceChoice}>
                <span className={styles.choiceIcon}>{attendanceStatus === "attending" ? <Check aria-hidden="true" /> : <CheckCircle2 aria-hidden="true" />}</span>
                <span><strong>Yes, I’ll Be There</strong><small>Delighted to celebrate <br />with you</small></span>
              </button>
              <button type="button" aria-pressed={attendanceStatus === "declined"}
                onClick={() => setAttendanceStatus("declined")} className={styles.attendanceChoice}>
                <span className={styles.choiceIcon}><XCircle aria-hidden="true" /></span>
                <span><strong>Regretfully Decline</strong><small>Will celebrate from afar</small></span>
              </button>
            </div>
          </fieldset>

          {attendanceStatus === "attending" && <div className={styles.attendanceDetails}>
            <div className={styles.guestsPanel}>
              <Users className={styles.panelIcon} aria-hidden="true" />
              <div className={styles.guestField}>
                <label htmlFor="number-of-guests" className={styles.fieldLabel}>Number of Guests Attending</label>
                <Select id="number-of-guests" aria-describedby="guest-allowance" options={guestCountOptions}
                  value={String(numberOfGuests)} onChange={(e) => setNumberOfGuests(Number(e.target.value))} />
                <p id="guest-allowance" className={styles.helper}>Your invitation allows up to {guest.maximumGuests} attendee{guest.maximumGuests > 1 ? "s" : ""}.</p>
              </div>
            </div>
            <fieldset className={styles.mealPanel}>
              <legend className={styles.visuallyHidden}>Dietary / Meal Preference</legend>
              <div className={styles.panelHeading} aria-hidden="true"><Utensils /><span className={styles.fieldLabel}>Dietary / Meal Preference</span></div>
              <div className={styles.mealChoices}>
                {["Standard", "Vegetarian", "Vegan", "Halal", "Gluten-Free", "Other"].map((diet) => (
                  <button key={diet} type="button" aria-pressed={mealPreference === diet}
                    onClick={() => setMealPreference(diet)} className={styles.mealChoice}>
                    {mealPreference === diet && <Check aria-hidden="true" />}{diet}
                  </button>
                ))}
              </div>
              {mealPreference === "Other" && <div className={styles.customMeal}>
                <label htmlFor="custom-meal" className={styles.fieldLabel}>Your dietary requirements</label>
                <input id="custom-meal" type="text" placeholder="Let us know about any allergies or dietary requirements…"
                  value={customMeal} onChange={(e) => setCustomMeal(e.target.value)} maxLength={100} />
              </div>}
            </fieldset>
          </div>}

          <div className={styles.wishes}>
            <label htmlFor="wishes" className={styles.panelHeading}>
              <MessageSquare aria-hidden="true" />
              <span className={styles.fieldLabel}>{attendanceStatus === "attending" ? "Wishes for the Couple (Optional)" : "Send Warm Wishes (Optional)"}</span>
            </label>
            <Textarea id="wishes" aria-describedby="wishes-count"
              placeholder={attendanceStatus === "attending"
                ? "Leave a note or sweet message for the bride & groom…"
                : "Send your warm regards or love to the happy couple…"}
              value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={1000} />
            <p id="wishes-count" className={styles.characterCount}>{message.length}/1000 characters</p>
          </div>

          <button type="submit" disabled={submitting} className={styles.submitButton}>
            {submitting && <span className={styles.spinner} aria-hidden="true" />}
            {submitting ? "Submitting Response…" : hasPreviousRsvp ? "Update RSVP" : "Submit RSVP"}
          </button>
        </form>
      )}

      <footer className={styles.footer}>
        <div className={styles.actions}>
          <Link href={getWeddingPath(token)} className={styles.outlineButton}><Calendar aria-hidden="true" />View Wedding Details</Link>
          <button type="button" onClick={handleWhatsAppShare} className={styles.whatsappButton}>
            <MessageCircle aria-hidden="true" />Share on WhatsApp
          </button>
        </div>
        <p className={styles.token}>Personal Invitation Token: <code>{guest.invitationToken}</code></p>
      </footer>
      {toast.show && <Toast message={toast.message} type={toast.type}
        onClose={() => setToast((prev) => ({ ...prev, show: false }))} />}
      {wedding?.musicEnabled && (wedding.backgroundMusicUrl || wedding.musicUrl) && (
        <MusicPlayer url={(wedding.backgroundMusicUrl || wedding.musicUrl) as string}
          title={wedding.musicTitle || "Wedding Music"} theme={theme} />
      )}
    </InvitationFrame>
  );
}
