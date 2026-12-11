import argon2 from "argon2";
import { httpError } from "../../common/errors.js";
import * as userRepository from "../../db/repositories/user.repository.js";

export const toPublicUser = (user) => ({
  id: String(user._id),
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  role: user.role,
  ...(user.organizationName ? { organizationName: user.organizationName } : {}),
});

export const register = async ({ firstName, lastName, email, password, role, organizationName }) => {
  if (await userRepository.existsByEmail(email)) {
    throw httpError(409, "Un compte existe déjà avec cet email");
  }

  const passwordHash = await argon2.hash(password);

  try {
    return await userRepository.create({ firstName, lastName, email, passwordHash, role, organizationName });
  } catch (err) {
    if (err?.code === 11000) throw httpError(409, "Un compte existe déjà avec cet email");
    throw err;
  }
};

export const login = async (email, password) => {
  const user = await userRepository.findByEmailWithHash(email);
  // Même message que l'e-mail soit inconnu ou le mot de passe faux : la réponse ne révèle pas si le compte existe.
  if (!user || !(await argon2.verify(user.passwordHash, password))) {
    throw httpError(401, "Email ou mot de passe incorrect");
  }
  return user;
};

export const findUserById = (id) => userRepository.findById(id);
