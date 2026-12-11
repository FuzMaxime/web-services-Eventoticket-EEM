import { z } from "zod";
import { ROLES } from "../../db/models/index.js";

export const RegisterUserSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(1, "Le prénom doit contenir au moins 1 caractère")
      .max(50, "Le prénom ne peut pas dépasser 50 caractères"),
    lastName: z
      .string()
      .trim()
      .min(1, "Le nom doit contenir au moins 1 caractère")
      .max(50, "Le nom ne peut pas dépasser 50 caractères"),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.email("Format de l'email invalide")),
    password: z
      .string()
      .min(12, "Le mot de passe doit contenir au moins 12 caractères")
      .max(128, "Le mot de passe ne peut pas dépasser 128 caractères"),
    role: z.enum(ROLES, {
      error: `Le rôle doit forcément être : ${ROLES.join(", ")}`,
    }),
    organizationName: z
      .string()
      .trim()
      .min(2, "Le nom de l'organisation doit faire au moins 2 caractères")
      .max(100, "Le nom de l'organisation ne peut pas dépasser 100 caractères")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "organizer" && !data.organizationName) {
      ctx.addIssue({
        code: "custom",
        path: ["organizationName"],
        message:
          "Le nom de l'organisation est obligatoire pour un organisateur",
      });
    }
    if (data.role !== "organizer" && data.organizationName !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["organizationName"],
        message:
          "Pour créer une organisation il faut avoir le rôle 'organizer'",
      });
    }
  });

export const LoginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Format de l'email invalide")),
  password: z.string().min(1, "Le mot de passe est obligatoire"),
});
