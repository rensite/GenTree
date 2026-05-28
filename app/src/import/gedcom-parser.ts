import { parse } from 'parse-gedcom';

export type GedNode = {
  type: string;
  data?: {
    xref_id?: string;
    formal_name?: string;
    pointer?: string;
    [k: string]: unknown;
  };
  value?: string;
  children?: GedNode[];
};

export function parseGedcom(text: string): GedNode {
  return parse(text) as unknown as GedNode;
}

export function childrenOfType(node: GedNode, type: string): GedNode[] {
  return (node.children ?? []).filter((c) => c.type === type);
}

export function firstChildOfType(node: GedNode, type: string): GedNode | undefined {
  return (node.children ?? []).find((c) => c.type === type);
}

export function valueOf(node: GedNode | undefined): string | undefined {
  if (!node) return undefined;
  if (typeof node.value === 'string' && node.value.trim()) return node.value.trim();
  // some parsers stash value under data
  const d = node.data;
  if (d) {
    if (typeof d.value === 'string') return (d.value as string).trim();
    if (typeof d.formal_name === 'string' && d.formal_name !== d.formal_name.toUpperCase()) {
      // skip uppercase formal names
    }
  }
  return undefined;
}

export function findChildValue(node: GedNode, path: string[]): string | undefined {
  let cur: GedNode | undefined = node;
  for (const step of path) {
    cur = cur ? firstChildOfType(cur, step) : undefined;
    if (!cur) return undefined;
  }
  return valueOf(cur);
}
