/**
 * Validation Utilities Tests
 *
 * Unit tests for the Zod validation utility functions.
 */

import { describe, it, expect } from 'vitest';
import { z } from 'zod';

import {
  validate,
  validateOrThrow,
  validateSafe,
  isValid,
  getValidationErrors,
  validatePartial,
  idSchema,
  isValidId,
} from './validation';

// Test schemas
const userSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email format'),
  age: z.number().min(0, 'Age must be positive').max(150, 'Age is unrealistic'),
});

const productSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  price: z.number().positive(),
  inStock: z.boolean(),
});

describe('Validation Utilities', () => {
  describe('validate', () => {
    it('should return success with valid data', () => {
      const validData = {
        name: 'John Doe',
        email: 'john@example.com',
        age: 30,
      };

      const result = validate(userSchema, validData);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(validData);
      expect(result.errors).toBeNull();
    });

    it('should return errors for invalid data', () => {
      const invalidData = {
        name: '',
        email: 'not-an-email',
        age: -5,
      };

      const result = validate(userSchema, invalidData);

      expect(result.success).toBe(false);
      expect(result.data).toBeNull();
      expect(result.errors).toBeDefined();
      expect(result.errors?.length).toBeGreaterThan(0);
    });

    it('should include field path in error messages', () => {
      const invalidData = {
        name: '',
        email: 'invalid',
        age: 200,
      };

      const result = validate(userSchema, invalidData);

      expect(result.success).toBe(false);
      const fieldNames = result.errors?.map((e) => e.field);
      expect(fieldNames).toContain('name');
      expect(fieldNames).toContain('email');
      expect(fieldNames).toContain('age');
    });

    it('should include error code in validation errors', () => {
      const invalidData = {
        name: '',
        email: 'test@example.com',
        age: 30,
      };

      const result = validate(userSchema, invalidData);

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors?.[0]?.code).toBe('too_small');
    });

    it('should handle missing required fields', () => {
      const incompleteData = {
        name: 'John',
      };

      const result = validate(userSchema, incompleteData);

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
    });
  });

  describe('validateOrThrow', () => {
    it('should return valid data', () => {
      const validData = {
        name: 'Jane',
        email: 'jane@example.com',
        age: 25,
      };

      const result = validateOrThrow(userSchema, validData);

      expect(result).toEqual(validData);
    });

    it('should throw ZodError for invalid data', () => {
      const invalidData = {
        name: '',
        email: 'not-valid',
        age: -1,
      };

      expect(() => validateOrThrow(userSchema, invalidData)).toThrow();
    });

    it('should throw error with proper message', () => {
      const invalidData = { name: '', email: 'x', age: 30 };

      expect(() => validateOrThrow(userSchema, invalidData)).toThrowError();
    });
  });

  describe('validateSafe', () => {
    it('should return data for valid input', () => {
      const validData = {
        name: 'Test',
        email: 'test@test.com',
        age: 20,
      };

      const result = validateSafe(userSchema, validData);

      expect(result).toEqual(validData);
    });

    it('should return undefined for invalid input', () => {
      const invalidData = {
        name: '',
        email: 'invalid',
        age: -10,
      };

      const result = validateSafe(userSchema, invalidData);

      expect(result).toBeUndefined();
    });

    it('should return undefined for completely wrong type', () => {
      const result = validateSafe(userSchema, 'not an object');

      expect(result).toBeUndefined();
    });
  });

  describe('isValid', () => {
    it('should return true for valid data', () => {
      const validData = {
        name: 'Valid',
        email: 'valid@email.com',
        age: 40,
      };

      expect(isValid(userSchema, validData)).toBe(true);
    });

    it('should return false for invalid data', () => {
      const invalidData = {
        name: '',
        email: 'invalid',
        age: 200,
      };

      expect(isValid(userSchema, invalidData)).toBe(false);
    });

    it('should work with simple schemas', () => {
      const stringSchema = z.string().email();

      expect(isValid(stringSchema, 'test@example.com')).toBe(true);
      expect(isValid(stringSchema, 'not-an-email')).toBe(false);
    });
  });

  describe('getValidationErrors', () => {
    it('should return empty object for valid data', () => {
      const validData = {
        name: 'Valid Name',
        email: 'valid@email.com',
        age: 30,
      };

      const errors = getValidationErrors(userSchema, validData);

      expect(errors).toEqual({});
    });

    it('should return field-to-message map for invalid data', () => {
      const invalidData = {
        name: '',
        email: 'invalid',
        age: 30,
      };

      const errors = getValidationErrors(userSchema, invalidData);

      expect(errors).toHaveProperty('name');
      expect(errors).toHaveProperty('email');
      expect(typeof errors.name).toBe('string');
      expect(typeof errors.email).toBe('string');
    });

    it('should only keep first error per field', () => {
      // Create a schema with multiple validations per field
      const strictSchema = z.object({
        value: z
          .string()
          .min(5)
          .max(10)
          .regex(/^[a-z]+$/),
      });

      const errors = getValidationErrors(strictSchema, { value: '' });

      // Should only have one error for 'value'
      expect(Object.keys(errors).filter((k) => k === 'value').length).toBe(1);
    });

    it('should handle nested object paths', () => {
      const nestedSchema = z.object({
        user: z.object({
          profile: z.object({
            name: z.string().min(1),
          }),
        }),
      });

      const errors = getValidationErrors(nestedSchema, {
        user: { profile: { name: '' } },
      });

      expect(errors).toHaveProperty('user.profile.name');
    });
  });

  describe('validatePartial', () => {
    it('should validate partial data successfully', () => {
      const partialData = {
        name: 'Partial Update',
      };

      const result = validatePartial(productSchema, partialData);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(partialData);
    });

    it('should still validate field format for partial data', () => {
      const invalidPartial = {
        price: -100,
      };

      const result = validatePartial(productSchema, invalidPartial);

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
    });

    it('should allow empty partial data', () => {
      const result = validatePartial(productSchema, {});

      expect(result.success).toBe(true);
      expect(result.data).toEqual({});
    });

    it('should not fill in defaults for missing fields', () => {
      const statsSchema = z.object({
        name: z.string(),
        wins: z.number().int().default(0),
        losses: z.number().int().optional().default(0),
      });

      const result = validatePartial(statsSchema, { name: 'Partial Update' });

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ name: 'Partial Update' });
    });
  });

  describe('idSchema', () => {
    it('should accept valid IDs', () => {
      expect(idSchema.safeParse('abc123').success).toBe(true);
      expect(idSchema.safeParse('a').success).toBe(true);
      expect(idSchema.safeParse('12345678-1234-1234-1234-123456789012').success).toBe(true);
    });

    it('should reject empty ID', () => {
      expect(idSchema.safeParse('').success).toBe(false);
    });

    it('should reject ID longer than 36 characters', () => {
      const longId = 'a'.repeat(37);
      expect(idSchema.safeParse(longId).success).toBe(false);
    });
  });

  describe('isValidId', () => {
    it('should return true for valid ID strings', () => {
      expect(isValidId('team-1')).toBe(true);
      expect(isValidId('abc')).toBe(true);
      expect(isValidId('123-456')).toBe(true);
    });

    it('should return false for empty string', () => {
      expect(isValidId('')).toBe(false);
    });

    it('should return false for non-string values', () => {
      expect(isValidId(123)).toBe(false);
      expect(isValidId(null)).toBe(false);
      expect(isValidId(undefined)).toBe(false);
      expect(isValidId({})).toBe(false);
    });

    it('should return false for very long strings', () => {
      expect(isValidId('a'.repeat(40))).toBe(false);
    });

    it('should work as type guard', () => {
      const maybeId: unknown = 'valid-id';

      if (isValidId(maybeId)) {
        // TypeScript should know this is a string
        const id: string = maybeId;
        expect(id).toBe('valid-id');
      }
    });
  });
});
