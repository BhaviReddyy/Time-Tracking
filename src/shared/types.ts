import z from "zod";

export const ActivitySchema = z.object({
  id: z.number(),
  user_id: z.string(),
  activity_name: z.string(),
  duration_minutes: z.number().int().min(1),
  category: z.string().nullable(),
  date: z.string(),
  notes: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Activity = z.infer<typeof ActivitySchema>;

export const CreateActivitySchema = z.object({
  activity_name: z.string().min(1, "Activity name is required"),
  duration_minutes: z.number().int().min(1, "Duration must be at least 1 minute"),
  category: z.string().optional(),
  date: z.string(),
  notes: z.string().optional(),
});

export type CreateActivityInput = z.infer<typeof CreateActivitySchema>;

export const UpdateActivitySchema = z.object({
  activity_name: z.string().min(1).optional(),
  duration_minutes: z.number().int().min(1).optional(),
  category: z.string().optional(),
  notes: z.string().optional(),
});

export type UpdateActivityInput = z.infer<typeof UpdateActivitySchema>;
