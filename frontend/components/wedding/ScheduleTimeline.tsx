"use client";

import { useRef, useState } from "react";
import { CalendarDays, Camera, Clock, Gem, GlassWater, Music2, Utensils } from "lucide-react";
import { GalleryPhoto, ScheduleEvent } from "@/types";
import { formatWeddingDate, formatWeddingTime } from "@/utils/formatters";
import { PhotoGallery } from "./PhotoGallery";

function eventIcon(name: string) {
  if (/ceremony|vows/i.test(name)) return Gem;
  if (/cocktail|drink|toast/i.test(name)) return GlassWater;
  if (/dinner|lunch|meal/i.test(name)) return Utensils;
  if (/music|dance|celebration|party/i.test(name)) return Music2;
  return Clock;
}

export function ScheduleTimeline({ events, photos = [], coupleName, weddingDate }: {
  events: ScheduleEvent[];
  photos?: GalleryPhoto[];
  coupleName?: string;
  weddingDate?: string;
}) {
  const [tab, setTab] = useState(events.length ? "timeline" : "gallery");
  const tabList = useRef<HTMLDivElement>(null);
  if (!events.length && !photos.length) return null;
  const activeTab = events.length && photos.length ? tab : events.length ? "timeline" : "gallery";
  const tabs = [
    ...(events.length ? [{ id: "timeline", label: "Event timeline", icon: CalendarDays }] : []),
    ...(photos.length ? [{ id: "gallery", label: "Photo gallery", icon: Camera }] : []),
  ];

  return (
    <section id="schedule" className="wedding-section wedding-container wedding-program">
      <div className="wedding-heading wedding-program-heading">
        <span className="wedding-program-icon" aria-hidden="true"><Clock /></span>
        <h2>{photos.length ? (events.length ? "Program & Gallery" : "Our Photo Gallery") : "Wedding Schedule"}</h2>
        <p>{[coupleName, formatWeddingDate(weddingDate)].filter(Boolean).join(" • ")}</p>
        <span className="wedding-program-rule" aria-hidden="true">✦</span>
      </div>
      <div ref={tabList} role="tablist" aria-label="Wedding program and photos" className="wedding-program-tabs" onKeyDown={(event) => {
        const current = tabs.findIndex((item) => item.id === activeTab);
        let next = current;
        if (event.key === "ArrowRight") next = (current + 1) % tabs.length;
        else if (event.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        else return;
        event.preventDefault();
        setTab(tabs[next].id);
        tabList.current?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
      }}>
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} id={`program-tab-${id}`} type="button" role="tab" aria-selected={activeTab === id} aria-controls={`program-panel-${id}`} tabIndex={activeTab === id ? 0 : -1} onClick={() => setTab(id)}><Icon aria-hidden="true" /><span>{label}</span></button>)}
      </div>
      {events.length > 0 && <div role="tabpanel" id="program-panel-timeline" aria-labelledby="program-tab-timeline" hidden={activeTab !== "timeline"} tabIndex={0}>
      <ol className="wedding-program-timeline">
        {events.map((event, index) => {
          const Icon = eventIcon(event.eventName);
          return (
            <li key={event._id || index}>
              <span className="wedding-program-event-icon"><Icon aria-hidden="true" /></span>
              <div className="wedding-card wedding-program-event">
                <div><h3>{event.eventName}</h3>{event.startTime && <span className="wedding-program-time">{formatWeddingTime(event.startTime)}</span>}</div>
                {event.eventDate && <p className="wedding-program-date">{formatWeddingDate(event.eventDate)}</p>}
                {event.description && <p>{event.description}</p>}
              </div>
            </li>
          );
        })}
      </ol>
      </div>}
      {photos.length > 0 && <div role="tabpanel" id="program-panel-gallery" aria-labelledby="program-tab-gallery" hidden={activeTab !== "gallery"} tabIndex={0}><PhotoGallery photos={photos} /></div>}
    </section>
  );
}
