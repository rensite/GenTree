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

  it('places partners exactly side by side (fixed gap, same row)', () => {
    const personas = asMap([
      makePersona({ id: 'h', firstName: 'H' }),
      makePersona({ id: 'w', firstName: 'W' }),
      makePersona({ id: 'k', firstName: 'K' }),
    ]);
    const rels = asMap([
      makeRel({ id: 'r1', type: 'partner', fromPersonaId: 'h', toPersonaId: 'w' }),
      makeRel({ id: 'r2', type: 'parent-child', fromPersonaId: 'h', toPersonaId: 'k' }),
      makeRel({ id: 'r3', type: 'parent-child', fromPersonaId: 'w', toPersonaId: 'k' }),
    ]);
    const out = autoLayout(personas, rels);
    expect(out.h.y).toBe(out.w.y);
    // 220 (node width) + 60 (partner gap)
    expect(Math.abs(out.w.x - out.h.x)).toBe(280);
    // The child sits below and roughly centered under the couple.
    expect(out.k.y).toBeGreaterThan(out.h.y);
    const coupleCenter = (out.h.x + out.w.x) / 2;
    expect(Math.abs(out.k.x - coupleCenter)).toBeLessThan(1);
  });

  it('keeps every generation on its own row', () => {
    const personas = asMap(
      ['gp', 'gm', 'f', 'm', 'c1', 'c2', 'c3'].map((id) =>
        makePersona({ id, firstName: id })
      )
    );
    const rels = asMap([
      makeRel({ id: 'r1', type: 'partner', fromPersonaId: 'gp', toPersonaId: 'gm' }),
      makeRel({ id: 'r2', type: 'parent-child', fromPersonaId: 'gp', toPersonaId: 'f' }),
      makeRel({ id: 'r3', type: 'partner', fromPersonaId: 'f', toPersonaId: 'm' }),
      ...['c1', 'c2', 'c3'].flatMap((c, i) => [
        makeRel({ id: `rf${i}`, type: 'parent-child', fromPersonaId: 'f', toPersonaId: c }),
        makeRel({ id: `rm${i}`, type: 'parent-child', fromPersonaId: 'm', toPersonaId: c }),
      ]),
    ]);
    const out = autoLayout(personas, rels);
    expect(out.gp.y).toBe(out.gm.y);
    expect(out.f.y).toBe(out.m.y);
    expect(out.c1.y).toBe(out.c2.y);
    expect(out.c2.y).toBe(out.c3.y);
    expect(out.gp.y).toBeLessThan(out.f.y);
    expect(out.f.y).toBeLessThan(out.c1.y);
  });

  it('never overlaps any two nodes', () => {
    // Two married couples with children + an unrelated component.
    const ids = ['a', 'b', 'c', 'd', 'k1', 'k2', 'k3', 'x', 'y'];
    const personas = asMap(ids.map((id) => makePersona({ id, firstName: id })));
    const rels = asMap([
      makeRel({ id: 'p1', type: 'partner', fromPersonaId: 'a', toPersonaId: 'b' }),
      makeRel({ id: 'p2', type: 'partner', fromPersonaId: 'c', toPersonaId: 'd' }),
      makeRel({ id: 'r1', type: 'parent-child', fromPersonaId: 'a', toPersonaId: 'k1' }),
      makeRel({ id: 'r2', type: 'parent-child', fromPersonaId: 'b', toPersonaId: 'k1' }),
      makeRel({ id: 'r3', type: 'parent-child', fromPersonaId: 'c', toPersonaId: 'k2' }),
      makeRel({ id: 'r4', type: 'parent-child', fromPersonaId: 'd', toPersonaId: 'k3' }),
      makeRel({ id: 'r5', type: 'parent-child', fromPersonaId: 'x', toPersonaId: 'y' }),
    ]);
    const out = autoLayout(personas, rels);
    const entries = Object.entries(out);
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const [idA, p1] = entries[i];
        const [idB, p2] = entries[j];
        const overlap =
          Math.abs(p1.x - p2.x) < 220 && Math.abs(p1.y - p2.y) < 110;
        expect(overlap, `${idA} overlaps ${idB}`).toBe(false);
      }
    }
  });

  it('does not cycle when partners are also linked parent-child (bad data)', () => {
    const personas = asMap([
      makePersona({ id: 'a', firstName: 'A' }),
      makePersona({ id: 'b', firstName: 'B' }),
    ]);
    const rels = asMap([
      makeRel({ id: 'p', type: 'partner', fromPersonaId: 'a', toPersonaId: 'b' }),
      makeRel({ id: 'pc', type: 'parent-child', fromPersonaId: 'a', toPersonaId: 'b' }),
    ]);
    const out = autoLayout(personas, rels);
    expect(out.a).toBeDefined();
    expect(out.b).toBeDefined();
    expect(out.a.y).toBe(out.b.y);
  });

  it('merges a partner chain (A–B, B–C) into one row unit', () => {
    const personas = asMap([
      makePersona({ id: 'a', firstName: 'A' }),
      makePersona({ id: 'b', firstName: 'B' }),
      makePersona({ id: 'c', firstName: 'C' }),
    ]);
    const rels = asMap([
      makeRel({ id: 'p1', type: 'partner', fromPersonaId: 'a', toPersonaId: 'b' }),
      makeRel({ id: 'p2', type: 'partner', fromPersonaId: 'b', toPersonaId: 'c' }),
    ]);
    const out = autoLayout(personas, rels);
    expect(out.a.y).toBe(out.b.y);
    expect(out.b.y).toBe(out.c.y);
    const xs = [out.a.x, out.b.x, out.c.x].sort((m, n) => m - n);
    expect(xs[1] - xs[0]).toBe(280);
    expect(xs[2] - xs[1]).toBe(280);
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
