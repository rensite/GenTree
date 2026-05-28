export type PartialDate = {
  year?: number;
  month?: number;
  day?: number;
  approximate?: boolean;
  qualifier?: 'before' | 'after' | 'about' | 'between';
  endYear?: number;
};

export type Gender = 'male' | 'female' | 'other' | 'unknown';

export type Persona = {
  id: string;
  firstName: string;
  lastName?: string;
  maidenName?: string;
  nicknames?: string[];

  gender?: Gender;
  birthDate?: PartialDate;
  deathDate?: PartialDate;
  birthPlace?: string;
  deathPlace?: string;
  isLiving?: boolean;

  bio?: string;
  occupation?: string;

  avatarId?: string;
  mediaIds: string[];
  storyIds: string[];

  position: { x: number; y: number };
  tags?: string[];

  createdAt: string;
  updatedAt: string;
};

export type RelationshipType = 'parent-child' | 'partner' | 'sibling' | 'custom';

export type Relationship = {
  id: string;
  type: RelationshipType;
  fromPersonaId: string;
  toPersonaId: string;

  parentRole?: 'biological' | 'adoptive' | 'step' | 'foster';

  unionType?: 'marriage' | 'partnership' | 'engagement';
  startDate?: PartialDate;
  endDate?: PartialDate;
  endReason?: 'divorce' | 'death' | 'separation' | null;

  customLabel?: string;
  notes?: string;
  mediaIds?: string[];
  storyIds?: string[];

  createdAt: string;
  updatedAt: string;
};

export type MediaAsset = {
  id: string;
  kind: 'image' | 'video' | 'audio' | 'document' | 'text';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  blobKey: string;
  thumbnailBlobKey?: string;
  title?: string;
  description?: string;
  takenAt?: PartialDate;
  location?: string;
  personaIds: string[];
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export type Story = {
  id: string;
  title: string;
  body: string;
  authorPersonaId?: string;
  recordedAt?: PartialDate;
  eventDate?: PartialDate;
  personaIds: string[];
  relationshipIds?: string[];
  mediaIds?: string[];
  tags?: string[];
  createdAt: string;
  updatedAt: string;
};

export type Tree = {
  id: string;
  name: string;
  description?: string;
  personas: Record<string, Persona>;
  relationships: Record<string, Relationship>;
  media: Record<string, MediaAsset>;
  stories: Record<string, Story>;
  canvas: {
    viewport: { x: number; y: number; zoom: number };
  };
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
};

export const SCHEMA_VERSION = 1;
