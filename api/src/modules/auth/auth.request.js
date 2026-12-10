import { z } from "zod";

const allowedRoles = ["user", "organizer"];

export const RegisterUserSchema = z
  .object({
    firstname: z
      .string()
      .min(1, "Le nom d'utilisateur doit contenir au moins 1 caractères"),
    lastname: z
      .string()
      .min(1, "Le nom d'utilisateur doit contenir au moins 1 caractères"),
    email: z.email("Format de l'email invalide"),
    password: z
      .string()
      .min(12, "Le mot de passe doit contenir au moins 12 caractères"),
    role: z.string(),
    organizationName: z.optional(
      z
        .string()
        .min(2, "Le nom de l'organisation doit faire au moins 2 caractères")
        .max(
          100,
          "Le nom de l'organsation ne peut pas dépasser les 100 caractères",
        ),
    ),
  })
  .superRefine((data, ctx) => {
    if (!allowedRoles.includes(data.role)) {
      ctx.addIssue({
        code: "custom",
        path: ["role"],
        message: `le role doit forcément être : ${allowedRoles.join(", ")}`,
      });
    }
    if (data.organizationName != undefined && data.role != "organizer") {
      ctx.addIssue({
        code: "custom",
        path: ["organizationName"],
        message:
          "Pour créer une organisation il faut avoir le role 'organizer'",
      });
    }
  });
