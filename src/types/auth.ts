import type { Timestamp } from 'firebase/firestore';

export const PROFILE_CONSTRAINTS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 80,
  EMAIL_MIN: 3,
  EMAIL_MAX: 160,
  PHOTO_URL_MAX: 500,
  BIO_MAX: 240,
  PROVIDER_MAX: 60,
  DEVICE_LABEL_MAX: 120,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  bio?: string;
  rememberSession: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface LoginEvent {
  id: string;
  uid: string;
  provider: string;
  deviceLabel: string;
  createdAt: Timestamp | null;
}

export type PortalSection = 'overview' | 'profile' | 'history';
