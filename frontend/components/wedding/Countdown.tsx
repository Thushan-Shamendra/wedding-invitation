"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { formatWeddingDate } from "@/utils/formatters";

const secondsInDay = 86_400;

interface DateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

interface CountdownProps {
  weddingDate?: string;
  timeZone?: string;
}

function formatDayKey(year: number, month: number, day: number) {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getDateParts(timestamp: number, timeZone?: string): DateParts {
  const date = new Date(timestamp);

  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }).formatToParts(date);
      const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
      return {
        year: get("year"),
        month: get("month"),
        day: get("day"),
        hour: get("hour"),
        minute: get("minute"),
        second: get("second"),
      };
    } catch {
      // Fall back to the viewer's local timezone if an invalid timezone is provided.
    }
  }

  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
    second: date.getSeconds(),
  };
}

function getWeddingDateParts(weddingDate: string, timeZone?: string) {
  const match = weddingDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
    };
  }

  const parsed = new Date(weddingDate).getTime();
  if (!Number.isFinite(parsed)) return null;
  const parts = getDateParts(parsed, timeZone);
  return { year: parts.year, month: parts.month, day: parts.day };
}

function getTargetTimestamp(year: number, month: number, day: number, timeZone?: string) {
  if (timeZone) {
    try {
      // Refine once against the timezone offset at the wedding date to handle DST correctly.
      const approxUtc = Date.UTC(year, month - 1, day, 0, 0, 0);
      const localParts = getDateParts(approxUtc, timeZone);
      const offsetMs =
        Date.UTC(
          localParts.year,
          localParts.month - 1,
          localParts.day,
          localParts.hour,
          localParts.minute,
          localParts.second
        ) - approxUtc;
      return approxUtc - offsetMs;
    } catch {
      // Fall back to local timezone below.
    }
  }

  return new Date(year, month - 1, day).getTime();
}

export function Countdown({ weddingDate, timeZone }: CountdownProps) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (!weddingDate) return;
    const tick = () => setNow(Date.now());
    const firstTick = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(firstTick);
      window.clearInterval(interval);
    };
  }, [weddingDate]);

  if (!weddingDate || now === null) return null;

  const weddingParts = getWeddingDateParts(weddingDate, timeZone);
  if (!weddingParts) return null;

  const nowParts = getDateParts(now, timeZone);
  const weddingDayKey = formatDayKey(weddingParts.year, weddingParts.month, weddingParts.day);
  const todayKey = formatDayKey(nowParts.year, nowParts.month, nowParts.day);

  const target = getTargetTimestamp(weddingParts.year, weddingParts.month, weddingParts.day, timeZone);
  const remaining = Math.max(0, (target - now) / 1000);
  if (!Number.isFinite(remaining)) return null;

  const isBefore = todayKey < weddingDayKey && remaining > 0;
  const isToday = todayKey === weddingDayKey || (todayKey < weddingDayKey && remaining <= 0);
  const formattedDate = formatWeddingDate(weddingDate);

  if (isToday) {
    return (
      <section className="wedding-countdown wedding-countdown-celebration" aria-label="Wedding day">
        <div className="wedding-container wedding-celebration">
          <span className="wedding-celebration-icon" aria-hidden="true">
            <Heart strokeWidth={1.35} />
          </span>
          <h2 className="wedding-celebration-title">Today Is Our Special Day</h2>
          {formattedDate && <p className="wedding-celebration-date">{formattedDate}</p>}
        </div>
      </section>
    );
  }

  if (!isBefore) {
    return (
      <section className="wedding-countdown wedding-countdown-celebration" aria-label="Happily ever after">
        <div className="wedding-container wedding-celebration">
          <span className="wedding-celebration-icon" aria-hidden="true">
            <Heart strokeWidth={1.35} />
          </span>
          <p className="wedding-celebration-eyebrow">Our Forever Begins</p>
          <h2 className="wedding-celebration-title">Happily Ever After</h2>
          <div className="wedding-celebration-divider" aria-hidden="true">
            <Heart strokeWidth={1.6} />
          </div>
          <p className="wedding-celebration-message">
            Thank you for being part of our special day and celebrating our love with us.
          </p>
          {formattedDate && <p className="wedding-celebration-date">{formattedDate}</p>}
        </div>
      </section>
    );
  }

  const units = [
    { label: "Days", value: Math.floor(remaining / secondsInDay) },
    { label: "Hours", value: Math.floor((remaining % secondsInDay) / 3600) },
    { label: "Minutes", value: Math.floor((remaining % 3600) / 60) },
    { label: "Seconds", value: Math.floor(remaining % 60) },
  ];

  return (
    <section className="wedding-countdown">
      <div className="wedding-container">
        <h2 className="wedding-eyebrow wedding-ruled">Counting Down to Our Special Day</h2>
        <p>Every moment brings us closer to celebrating with the people we love most.</p>
        <dl className="wedding-countdown-grid">
          {units.map(({ label, value }) => (
            <div key={label} className="wedding-card wedding-countdown-unit">
              <dt>{label}</dt>
              <dd>{String(value).padStart(2, "0")}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
