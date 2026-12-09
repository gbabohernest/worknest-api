import * as z from 'zod';

export const CreateUserSchema = z.object({
  firstName: z.string().trim().min(2).max(100),

  lastName: z.string().trim().min(2).max(100),

  email: z
    .email()
    .trim()
    .transform((value: string) => value.toLowerCase())
    .pipe(z.string().max(254)),
  password: z.string().min(10).max(128),
});

export type CreateUserDto = z.infer<typeof CreateUserSchema>;
