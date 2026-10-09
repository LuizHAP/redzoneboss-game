import { z } from 'zod';

type PartialShape<T extends z.ZodRawShape> = { [K in keyof T]: z.ZodOptional<T[K]> };

// zod 4 fills in a field's default even when .partial() made the field optional, so an update
// built with .partial() would write the default over every field the caller did not send.
export function partialWithoutDefaults<T extends z.ZodRawShape>(
  schema: z.ZodObject<T>
): z.ZodObject<PartialShape<T>> {
  const shape = Object.fromEntries(
    Object.entries(schema.shape).map(([key, field]) => [
      key,
      field instanceof z.ZodDefault ? field.removeDefault() : field,
    ])
  );
  return schema.extend(shape).partial() as z.ZodObject<PartialShape<T>>;
}
