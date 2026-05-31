import { z } from 'zod';

// The zod schemas below are the single source of truth: every TS type in this
// file is inferred from its schema (see the `z.infer` exports at the bottom),
// so the runtime validators used at trust boundaries (import, GEDCOM mapping,
// IndexedDB load) can never drift from the compile-time types.

export const PartialDateSchema = z.object({
  year: z.number().optional(),
  month: z.number().optional(),
  day: z.number().optional(),
  approximate: z.boolean().optional(),
  qualifier: z.enum(['before', 'after', 'about', 'between']).optional(),
  endYear: z.number().optional(),
});

export const GenderSchema = z.enum(['male', 'female', 'other', 'unknown']);

export const PositionSchema = z.object({ x: z.number(), y: z.number() });

export const PersonaSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string().optional(),
  maidenName: z.string().optional(),
  nicknames: z.array(z.string()).optional(),

  gender: GenderSchema.optional(),
  birthDate: PartialDateSchema.optional(),
  deathDate: PartialDateSchema.optional(),
  birthPlace: z.string().optional(),
  deathPlace: z.string().optional(),
  isLiving: z.boolean().optional(),

  bio: z.string().optional(),
  occupation: z.string().optional(),

  avatarId: z.string().optional(),
  mediaIds: z.array(z.string()),
  storyIds: z.array(z.string()),

  position: PositionSchema,
  tags: z.array(z.string()).optional(),

  createdAt: z.string(),
  updatedAt: z.string(),
});

export const RelationshipTypeSchema = z.enum(['parent-child', 'partner', 'sibling', 'custom']);

export const RelationshipSchema = z.object({
  id: z.string(),
  type: RelationshipTypeSchema,
  fromPersonaId: z.string(),
  toPersonaId: z.string(),

  parentRole: z.enum(['biological', 'adoptive', 'step', 'foster']).optional(),

  unionType: z.enum(['marriage', 'partnership', 'engagement']).optional(),
  startDate: PartialDateSchema.optional(),
  endDate: PartialDateSchema.optional(),
  endReason: z.enum(['divorce', 'death', 'separation']).nullable().optional(),

  customLabel: z.string().optional(),
  notes: z.string().optional(),
  mediaIds: z.array(z.string()).optional(),
  storyIds: z.array(z.string()).optional(),

  createdAt: z.string(),
  updatedAt: z.string(),
});

export const MediaAssetSchema = z.object({
  id: z.string(),
  kind: z.enum(['image', 'video', 'audio', 'document', 'text']),
  fileName: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number(),
  blobKey: z.string(),
  thumbnailBlobKey: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  takenAt: PartialDateSchema.optional(),
  location: z.string().optional(),
  personaIds: z.array(z.string()),
  metadata: z.record(z.string(), z.unknown()).optional(),
  createdAt: z.string(),
});

export const StorySchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  authorPersonaId: z.string().optional(),
  recordedAt: PartialDateSchema.optional(),
  eventDate: PartialDateSchema.optional(),
  personaIds: z.array(z.string()),
  relationshipIds: z.array(z.string()).optional(),
  mediaIds: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const TreeSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  personas: z.record(z.string(), PersonaSchema),
  relationships: z.record(z.string(), RelationshipSchema),
  media: z.record(z.string(), MediaAssetSchema),
  stories: z.record(z.string(), StorySchema),
  canvas: z.object({
    viewport: z.object({ x: z.number(), y: z.number(), zoom: z.number() }),
  }),
  schemaVersion: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type PartialDate = z.infer<typeof PartialDateSchema>;
export type Gender = z.infer<typeof GenderSchema>;
export type Persona = z.infer<typeof PersonaSchema>;
export type RelationshipType = z.infer<typeof RelationshipTypeSchema>;
export type Relationship = z.infer<typeof RelationshipSchema>;
export type MediaAsset = z.infer<typeof MediaAssetSchema>;
export type Story = z.infer<typeof StorySchema>;
export type Tree = z.infer<typeof TreeSchema>;

export const SCHEMA_VERSION = 1;

/** Compact, human-readable summary of the first few validation issues. */
function formatTreeIssues(error: z.ZodError): string {
  return error.issues
    .slice(0, 5)
    .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
    .join('; ');
}

/**
 * Validate untrusted data against the tree schema. Throws a readable error on
 * failure. Use at every trust boundary where a Tree enters the app from outside
 * the live store (file import, GEDCOM mapping output).
 */
export function parseTree(data: unknown): Tree {
  const result = TreeSchema.safeParse(data);
  if (!result.success) {
    throw new Error(`Некорректная структура древа: ${formatTreeIssues(result.error)}`);
  }
  return result.data;
}

/** Non-throwing variant for best-effort recovery (e.g. loading from IndexedDB). */
export function safeParseTree(data: unknown): Tree | null {
  const result = TreeSchema.safeParse(data);
  return result.success ? result.data : null;
}
