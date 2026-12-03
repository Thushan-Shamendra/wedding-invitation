export interface Admin {
  _id: string;
  name: string;
  email: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  admin?: Admin;
  message?: string;
}

export interface ApiErrorResponse {
  success: boolean;
  message: string;
}

export interface WeddingVenue {
  name: string;
  hallName?: string;
  address: string;
  date?: string;
  time: string;
  googleMapsUrl: string;
  description: string;
}

export interface Wedding {
  _id?: string;
  weddingTitle: string;
  brideName: string;
  brideDescription: string;
  bridePhoto?: string;
  groomName: string;
  groomDescription: string;
  groomPhoto?: string;
  weddingDate: string;
  startTime: string;
  endTime: string;
  dressCode: string;
  contactBride: string;
  contactGroom: string;
  contactCoordinator: string;
  invitationHeading?: string;
  personalGuestGreeting?: string;
  invitationMessage?: string;
  invitationImage?: string;
  footerMessage?: string;
  websiteStatus?: "draft" | "published";
  ceremonyVenueName?: string;
  ceremonyHallName?: string;
  ceremonyAddress?: string;
  ceremonyDate?: string;
  ceremonyTime?: string;
  ceremonyGoogleMapsUrl?: string;
  ceremonyLatitude?: number | null;
  ceremonyLongitude?: number | null;
  ceremonyDescription?: string;
  receptionEnabled?: boolean;
  receptionVenueName?: string;
  receptionHallName?: string;
  receptionAddress?: string;
  receptionDate?: string;
  receptionTime?: string;
  receptionGoogleMapsUrl?: string;
  receptionLatitude?: number | null;
  receptionLongitude?: number | null;
  receptionDescription?: string;
  ceremonyVenue?: WeddingVenue;
  receptionVenue?: WeddingVenue;

  primaryColor?: string;
  secondaryColor?: string;
  backgroundColor?: string;
  textColor?: string;
  headingFont?: string;
  bodyFont?: string;
  themeStyle?: "classic" | "modern" | "minimal" | "luxury";
  musicEnabled?: boolean;
  backgroundMusicUrl?: string;
  musicTitle?: string;
  musicUrl?: string;
  rsvpEnabled?: boolean;
  personalInvitationEnabled?: boolean;
  personalizedInvitationsEnabled?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Guest {
  _id?: string;
  name: string;
  email?: string;
  phone?: string;
  maximumGuests: number;
  personalMessage?: string;
  invitationToken: string;
  rsvpStatus: "pending" | "attending" | "declined";
  createdAt?: string;
  updatedAt?: string;
}

export interface GuestStats {
  totalGuests: number;
  attending: number;
  declined: number;
  pending: number;
}

export interface PublicGuestInvitation {
  name: string;
  personalMessage?: string;
  maximumGuests: number;
  invitationToken: string;
  rsvpStatus: "pending" | "attending" | "declined";
}


export interface RSVP {
  _id: string;
  guest: Guest;
  attendanceStatus: "attending" | "declined";
  numberOfGuests: number;
  mealPreference?: string;
  message?: string;
  submittedAt: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicRSVP {
  attendanceStatus: "attending" | "declined";
  numberOfGuests: number;
  mealPreference?: string;
  message?: string;
  submittedAt: string;
}

export interface RSVPSubmitData {
  attendanceStatus: "attending" | "declined";
  numberOfGuests?: number;
  mealPreference?: string;
  message?: string;
}

export interface RSVPStats {
  totalResponses: number;
  attendingResponses: number;
  declinedResponses: number;
  totalGuestsAttending: number;
  pendingGuests: number;
}

export interface GalleryPhoto {
  _id: string;
  caption: string;
  order: number;
  positionX: number;
  positionY: number;
}

export interface ScheduleEvent {
  _id?: string;
  eventName: string;
  eventDate?: string;
  startTime: string;
  description?: string;
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

