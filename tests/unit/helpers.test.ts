import { describe, it, expect } from 'vitest';
import {
  slugify,
  formatMoney,
  toMinorUnits,
  generateOrderNumber,
  clamp,
  buildPagination,
  escapeHtml,
} from '../../src/utils/helpers';

describe('helpers', () => {
  describe('slugify', () => {
    it('lowercases and hyphenates', () => {
      expect(slugify('Hydra-Glow Vitamin C Serum')).toBe('hydra-glow-vitamin-c-serum');
    });
    it('strips special characters', () => {
      expect(slugify('Rosé & Bloom!! 50%')).toBe('ros-bloom-50');
    });
  });

  describe('formatMoney', () => {
    it('formats pence as pounds', () => {
      expect(formatMoney(2899)).toBe('£28.99');
      expect(formatMoney(0)).toBe('£0.00');
      expect(formatMoney(100000)).toBe('£1000.00');
    });
  });

  describe('toMinorUnits', () => {
    it('converts pounds to integer pence', () => {
      expect(toMinorUnits('28.99')).toBe(2899);
      expect(toMinorUnits(5)).toBe(500);
    });
  });

  describe('generateOrderNumber', () => {
    it('produces a unique BB- prefixed code', () => {
      const a = generateOrderNumber();
      const b = generateOrderNumber();
      expect(a).toMatch(/^BB-/);
      expect(a).not.toBe(b);
    });
  });

  describe('clamp', () => {
    it('bounds a number', () => {
      expect(clamp(5, 1, 10)).toBe(5);
      expect(clamp(-1, 1, 10)).toBe(1);
      expect(clamp(99, 1, 10)).toBe(10);
    });
  });

  describe('buildPagination', () => {
    it('computes pages and bounds', () => {
      const p = buildPagination(25, 2, 10);
      expect(p.totalPages).toBe(3);
      expect(p.hasPrev).toBe(true);
      expect(p.hasNext).toBe(true);
      expect(p.nextPage).toBe(3);
    });
    it('clamps an out-of-range page', () => {
      const p = buildPagination(5, 99, 10);
      expect(p.page).toBe(1);
      expect(p.hasNext).toBe(false);
    });
  });

  describe('escapeHtml', () => {
    it('escapes dangerous characters', () => {
      expect(escapeHtml('<script>"x"</script>')).toBe(
        '&lt;script&gt;&quot;x&quot;&lt;/script&gt;'
      );
    });
  });
});
