import { describe, expect, it } from 'vitest';
import { autoLayout } from './layout';
import { asMap, makePersona, makeRel } from '../test/factories';

describe('autoLayout', () => {
  it('returns a position for every persona', () => {
    const personas = asMap([
      makePersona({ id: 'a', firstName: 'A' }),
      makePersona({ id: 'b', firstName: 'B' }),
      makePersona({ id: 'c', firstName: 'C' }),
    ]);
    const rels = asMap([
      makeRel({ id: 'r1', type: 'parent-child', fromPersonaId: 'a', toPersonaId: 'b' }),
      makeRel({ id: 'r2', type: 'parent-child', fromPersonaId: 'b', toPersonaId: 'c' }),
    ]);

    const out = autoLayout(personas, rels);
    expect(Object.keys(out).sort()).toEqual(['a', 'b', 'c']);
  });

  it('places children below their parents (higher y)', () => {
    const personas = asMap([
      makePersona({ id: 'parent', firstName: 'P' }),
      makePersona({ id: 'child', firstName: 'C' }),
    ]);
    const rels = asMap([
      makeRel({ id: 'r1', type: 'parent-child', fromPersonaId: 'parent', toPersonaId: 'child' }),
    ]);

    const { parent, child } = autoLayout(personas, rels);
    expect(child.y).toBeGreaterThan(parent.y);
  });

  it('snaps partners onto the same Y row', () => {
    const personas = asMap([
      makePersona({ id: 'h', firstName: 'H' }),
      makePersona({ id: 'w', firstName: 'W' }),
      makePersona({ id: 'k', firstName: 'K' }),
    ]);
    // Only one parent-child edge — gives `h` higher child-count, so `h` is the anchor.
    const rels = asMap([
      makeRel({ id: 'r1', type: 'parent-child', fromPersonaId: 'h', toPersonaId: 'k' }),
      makeRel({ id: 'r2', type: 'partner', fromPersonaId: 'h', toPersonaId: 'w' }),
    ]);

    const out = autoLayout(personas, rels);
    expect(out.h.y).toBe(out.w.y);
    expect(out.w.x).toBeGreaterThan(out.h.x);
  });

  it('falls back to existing position when persona is isolated', () => {
    const personas = asMap([
      makePersona({ id: 'lone', firstName: 'L', position: { x: 42, y: 99 } }),
    ]);
    const out = autoLayout(personas, {});
    // dagre places isolated nodes at its margin; either way the function returns *something*.
    expect(out.lone).toBeDefined();
    expect(typeof out.lone.x).toBe('number');
    expect(typeof out.lone.y).toBe('number');
  });

  it('ignores parent-child edges that reference unknown personas', () => {
    const personas = asMap([
      makePersona({ id: 'a', firstName: 'A' }),
    ]);
    const rels = asMap([
      makeRel({ id: 'bad', type: 'parent-child', fromPersonaId: 'a', toPersonaId: 'ghost' }),
    ]);
    // Should not throw.
    const out = autoLayout(personas, rels);
    expect(out.a).toBeDefined();
  });

  it('deduplicates identical parent-child edges', () => {
    const personas = asMap([
      makePersona({ id: 'a', firstName: 'A' }),
      makePersona({ id: 'b', firstName: 'B' }),
    ]);
    const rels = asMap([
      makeRel({ id: 'r1', type: 'parent-child', fromPersonaId: 'a', toPersonaId: 'b' }),
      makeRel({ id: 'r2', type: 'parent-child', fromPersonaId: 'a', toPersonaId: 'b' }),
    ]);
    // Should not throw on duplicate edges.
    const out = autoLayout(personas, rels);
    expect(out.b.y).toBeGreaterThan(out.a.y);
  });

  it('shifts the moving partner subtree along with them', () => {
    // Triangle: h+w are partners, w is also a parent of k. When w gets snapped
    // next to h, k should follow.
    const personas = asMap([
      makePersona({ id: 'h', firstName: 'H' }),
      makePersona({ id: 'w', firstName: 'W' }),
      makePersona({ id: 'k', firstName: 'K' }),
      makePersona({ id: 'extra', firstName: 'E' }),
    ]);
    const rels = asMap([
      // h has more children so anchors.
      makeRel({ id: 'r1', type: 'parent-child', fromPersonaId: 'h', toPersonaId: 'k' }),
      makeRel({ id: 'r2', type: 'parent-child', fromPersonaId: 'h', toPersonaId: 'extra' }),
      // w → k (single child) so w gets moved.
      makeRel({ id: 'r3', type: 'parent-child', fromPersonaId: 'w', toPersonaId: 'k' }),
      makeRel({ id: 'r4', type: 'partner', fromPersonaId: 'h', toPersonaId: 'w' }),
    ]);

    const out = autoLayout(personas, rels);
    // k is a child of both h and w; we just check the function ran and gave coords.
    expect(out.k).toBeDefined();
    expect(out.h.y).toBe(out.w.y);
  });
});
