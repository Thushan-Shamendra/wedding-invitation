import Link from "next/link";
import { Lock } from "lucide-react";
import { formatWeddingDate } from "@/utils/formatters";
import { Hearts } from "./Hearts";

interface WeddingFooterProps {
  brideName?: string;
  groomName?: string;
  weddingDate?: string;
  footerMessage?: string;
}

export function WeddingFooter({ brideName, groomName, weddingDate, footerMessage }: WeddingFooterProps) {
  const coupleNames = [brideName?.trim(), groomName?.trim()].filter(Boolean).join(" & ") || "Our Wedding";
  const formattedDate = formatWeddingDate(weddingDate);

  return (
    <footer className="wedding-footer">
      <div className="wedding-container">
        <Hearts />
        <p className="wedding-footer-names">{coupleNames}</p>
        {formattedDate && <p className="wedding-eyebrow">{formattedDate}</p>}
        <div className="wedding-footer-message-row">
          <p className="wedding-footer-message">{footerMessage?.trim() || "With love and gratitude"}</p>
          <Link
            href="/admin"
            className="wedding-admin-link"
            aria-label="Admin Login"
            title="Admin Login"
          >
            <Lock aria-hidden="true" />
          </Link>
        </div>
      </div>
    </footer>
  );
}
