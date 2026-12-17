import z from "zod";
import { toMonthValue } from "@/lib/utils/experience-date";

export const ExperienceSchema = z
    .object({
        id: z.number().optional(),
        user_id: z.number().optional(),
        role: z.string().min(2, "Role must be at least 2 characters long"),
        company: z.string().min(2, "Company must be at least 2 characters long"),
        start_date: z
            .string()
            .min(1, "Start date is required")
            .refine((val) => /^\d{4}-\d{2}(-\d{2})?$/.test(val.trim()), {
                message: "Start date must be a valid month and year",
            }),
        end_date: z
            .string()
            .nullable()
            .optional()
            .refine(
                (val) => !val || /^\d{4}-\d{2}(-\d{2})?$/.test(val.trim()),
                { message: "End date must be a valid month and year" }
            ),
        period: z.string().optional(),
        description: z.string().min(10, "Description must be at least 10 characters long"),
    })
    .refine(
        (data) => {
            if (!data.end_date) return true;
            const start = toMonthValue(data.start_date);
            const end = toMonthValue(data.end_date);
            if (!start || !end) return true;
            return end >= start;
        },
        {
            message: "End date must be the same as or after start date",
            path: ["end_date"],
        }
    );

export type Experience = z.infer<typeof ExperienceSchema>;
