/**
 * Utils Tests
 *
 * Unit tests for utility functions.
 */

import { describe, it, expect } from 'vitest';

import { cn } from '../utils';

describe('cn (className utility)', () => {
  it('should merge class names correctly', () => {
    const result = cn('text-red-500', 'bg-blue-500');
    expect(result).toBe('text-red-500 bg-blue-500');
  });

  it('should handle conditional classes', () => {
    const result = cn('base-class', true && 'conditional-class', false && 'hidden-class');
    expect(result).toBe('base-class conditional-class');
  });

  it('should handle undefined and null values', () => {
    const result = cn('base-class', undefined, null, 'another-class');
    expect(result).toBe('base-class another-class');
  });

  it('should handle empty strings', () => {
    const result = cn('base-class', '', 'another-class');
    expect(result).toBe('base-class another-class');
  });

  it('should handle arrays of classes', () => {
    const result = cn(['class1', 'class2'], 'class3');
    expect(result).toBe('class1 class2 class3');
  });

  it('should handle objects with boolean values', () => {
    const result = cn({
      class1: true,
      class2: false,
      class3: true,
    });
    expect(result).toBe('class1 class3');
  });

  it('should handle Tailwind conflict resolution with tailwind-merge', () => {
    // tailwind-merge should handle conflicting Tailwind classes
    const result = cn('px-4', 'px-8');
    // Later class should win
    expect(result).toBe('px-8');
  });

  it('should handle conflicting margin classes', () => {
    const result = cn('m-4', 'm-8');
    expect(result).toBe('m-8');
  });

  it('should handle different types of classes together', () => {
    const conditionalValue = undefined;
    const result = cn(
      'base-class',
      ['array-class1', 'array-class2'],
      { 'object-class': true, 'hidden-object': false },
      Boolean(conditionalValue) && 'conditional-class',
      null
    );
    expect(result).toBe('base-class array-class1 array-class2 object-class');
  });

  it('should handle no arguments', () => {
    const result = cn();
    expect(result).toBe('');
  });

  it('should handle single argument', () => {
    const result = cn('single-class');
    expect(result).toBe('single-class');
  });

  it('should handle complex Tailwind class combinations', () => {
    const result = cn(
      'text-sm font-medium text-gray-700',
      'hover:text-gray-900',
      'focus:outline-none focus:ring-2',
      'disabled:opacity-50'
    );
    expect(result).toContain('text-sm');
    expect(result).toContain('font-medium');
    expect(result).toContain('hover:text-gray-900');
  });

  it('should deduplicate identical classes', () => {
    const result = cn('text-red-500', 'text-red-500', 'bg-blue-500');
    expect(result).toBe('text-red-500 bg-blue-500');
  });

  it('should handle responsive variants correctly', () => {
    const result = cn('text-sm md:text-base lg:text-lg');
    expect(result).toBe('text-sm md:text-base lg:text-lg');
  });
});
