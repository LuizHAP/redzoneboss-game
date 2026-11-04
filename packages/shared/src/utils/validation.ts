import { z, ZodError, ZodSchema } from 'zod';

import { partialWithoutDefaults } from '../schemas/partialWithoutDefaults';

/**
 * Result type for validation operations
 */
export type ValidationResult<T> =
  | { success: true; data: T; errors: null }
  | { success: false; data: null; errors: ValidationError[] };

/**
 * Structured validation error
 */
export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

/**
 * Validates data against a Zod schema and returns a structured result
 *
 * @param schema - The Zod schema to validate against
 * @param data - The data to validate
 * @returns ValidationResult with either the validated data or structured errors
 */
export function validate<T>(schema: ZodSchema<T>, data: unknown): ValidationResult<T> {
  try {
    const validData = schema.parse(data);
    return { success: true, data: validData, errors: null };
  } catch (error) {
    if (error instanceof ZodError) {
      const errors: ValidationError[] = error.issues.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
        code: err.code,
      }));
      return { success: false, data: null, errors };
    }
    throw error;
  }
}

/**
 * Validates data and throws an error if validation fails
 * Use this when you want to fail fast on invalid data
 *
 * @param schema - The Zod schema to validate against
 * @param data - The data to validate
 * @returns The validated and typed data
 * @throws ZodError if validation fails
 */
export function validateOrThrow<T>(schema: ZodSchema<T>, data: unknown): T {
  return schema.parse(data);
}

/**
 * Safely validates data without throwing errors
 * Returns undefined if validation fails
 *
 * @param schema - The Zod schema to validate against
 * @param data - The data to validate
 * @returns The validated data or undefined
 */
export function validateSafe<T>(schema: ZodSchema<T>, data: unknown): T | undefined {
  const result = schema.safeParse(data);
  return result.success ? result.data : undefined;
}

/**
 * Check if data is valid according to a schema
 *
 * @param schema - The Zod schema to validate against
 * @param data - The data to validate
 * @returns True if valid, false otherwise
 */
export function isValid<T>(schema: ZodSchema<T>, data: unknown): boolean {
  return schema.safeParse(data).success;
}

/**
 * Get validation errors as a simple object map
 * Useful for form validation UI
 *
 * @param schema - The Zod schema to validate against
 * @param data - The data to validate
 * @returns Object with field names as keys and error messages as values
 */
export function getValidationErrors<T>(
  schema: ZodSchema<T>,
  data: unknown
): Record<string, string> {
  const result = schema.safeParse(data);
  if (result.success) {
    return {};
  }

  const errors: Record<string, string> = {};
  for (const error of result.error.issues) {
    const field = error.path.join('.');
    // Only keep the first error for each field
    if (errors[field] === undefined || errors[field] === '') {
      errors[field] = error.message;
    }
  }
  return errors;
}

/**
 * Partially validate data - only validates fields that are present
 * Useful for PATCH/update operations
 *
 * @param schema - The Zod schema (will be made partial)
 * @param data - The partial data to validate
 * @returns ValidationResult with the validated partial data
 */
export function validatePartial<T extends z.ZodRawShape>(
  schema: z.ZodObject<T>,
  data: unknown
): ValidationResult<z.infer<ReturnType<typeof partialWithoutDefaults<T>>>> {
  return validate(partialWithoutDefaults(schema), data);
}

/**
 * Create a validated ID generator
 * Ensures IDs follow expected format
 */
export const idSchema = z.string().min(1, 'ID is required').max(36, 'ID is too long');

/**
 * Validate that a string is a valid ID
 */
export function isValidId(id: unknown): id is string {
  return idSchema.safeParse(id).success;
}
