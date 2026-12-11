import Joi from "joi";
import { ROLES } from "./user.model.js";

const email = Joi.string()
  .trim()
  .lowercase()
  .max(254)
  // Pas de liste de TLD : les adresses de démonstration finissent par .test
  .email({ tlds: { allow: false } })
  .required()
  .messages({
    "string.base": "L'email doit être une chaîne de caractères",
    "string.empty": "L'email est obligatoire",
    "any.required": "L'email est obligatoire",
    "string.email": "Format de l'email invalide",
    "string.max": "L'email ne peut pas dépasser 254 caractères",
  });

const name = (label, article) =>
  Joi.string()
    .trim()
    .min(1)
    .max(50)
    .required()
    .messages({
      "string.base": `${article} ${label} doit être une chaîne de caractères`,
      "string.empty": `${article} ${label} doit contenir au moins 1 caractère`,
      "string.min": `${article} ${label} doit contenir au moins 1 caractère`,
      "string.max": `${article} ${label} ne peut pas dépasser 50 caractères`,
      "any.required": `${article} ${label} est obligatoire`,
    });

const objectMessages = {
  "object.base": "Le corps de la requête doit être un objet JSON",
  "object.unknown": "Champ non autorisé : {{#label}}",
};

export const RegisterUserSchema = Joi.object({
  firstName: name("prénom", "Le"),
  lastName: name("nom", "Le"),
  email,
  password: Joi.string().min(12).max(128).required().messages({
    "string.base": "Le mot de passe doit être une chaîne de caractères",
    "string.empty": "Le mot de passe doit contenir au moins 12 caractères",
    "string.min": "Le mot de passe doit contenir au moins 12 caractères",
    "string.max": "Le mot de passe ne peut pas dépasser 128 caractères",
    "any.required": "Le mot de passe est obligatoire",
  }),
  role: Joi.string()
    .valid(...ROLES)
    .required()
    .messages({
      "any.only": `Le rôle doit forcément être : ${ROLES.join(", ")}`,
      "string.base": `Le rôle doit forcément être : ${ROLES.join(", ")}`,
      "any.required": "Le rôle est obligatoire",
    }),
  organizationName: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .when("role", { is: "organizer", then: Joi.required(), otherwise: Joi.forbidden() })
    .messages({
      "string.base": "Le nom de l'organisation doit être une chaîne de caractères",
      "string.empty": "Le nom de l'organisation doit faire au moins 2 caractères",
      "string.min": "Le nom de l'organisation doit faire au moins 2 caractères",
      "string.max": "Le nom de l'organisation ne peut pas dépasser 100 caractères",
      "any.required": "Le nom de l'organisation est obligatoire pour un organisateur",
      "any.unknown": "Pour créer une organisation il faut avoir le rôle 'organizer'",
    }),
}).messages(objectMessages);

export const LoginSchema = Joi.object({
  email,
  password: Joi.string().required().messages({
    "string.base": "Le mot de passe est obligatoire",
    "string.empty": "Le mot de passe est obligatoire",
    "any.required": "Le mot de passe est obligatoire",
  }),
}).messages(objectMessages);
