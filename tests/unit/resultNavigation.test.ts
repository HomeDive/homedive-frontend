import { describe, expect, it } from 'vitest';
import {
  getNextActiveConstituencyCode,
  isEditableEventTarget,
} from '@/lib/resultNavigation';

describe('resultNavigation', () => {
  it('cycles forwards and backwards through the result codes', () => {
    const codes = ['E14001063', 'E14001064', 'E14001334'];

    expect(getNextActiveConstituencyCode(codes, undefined, 'next')).toBe(
      'E14001063',
    );
    expect(getNextActiveConstituencyCode(codes, undefined, 'previous')).toBe(
      'E14001334',
    );
    expect(getNextActiveConstituencyCode(codes, 'E14001063', 'next')).toBe(
      'E14001064',
    );
    expect(getNextActiveConstituencyCode(codes, 'E14001063', 'previous')).toBe(
      'E14001334',
    );
    expect(getNextActiveConstituencyCode(codes, 'E14001334', 'next')).toBe(
      'E14001063',
    );
  });

  it('returns undefined when there are no results to cycle', () => {
    expect(
      getNextActiveConstituencyCode([], 'E14001063', 'next'),
    ).toBeUndefined();
  });

  it('detects editable keyboard targets', () => {
    const textarea = document.createElement('textarea');
    const div = document.createElement('div');
    const contentEditableDiv = document.createElement('div');
    contentEditableDiv.setAttribute('contenteditable', 'true');

    expect(isEditableEventTarget(textarea)).toBe(true);
    expect(isEditableEventTarget(contentEditableDiv)).toBe(true);
    expect(isEditableEventTarget(div)).toBe(false);
    expect(isEditableEventTarget(null)).toBe(false);
  });
});
