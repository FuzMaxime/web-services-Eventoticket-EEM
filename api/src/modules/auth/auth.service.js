import argon2 from "argon2";
import { User } from "./user.model.js";
import { httpError } from "./auth.utils.js";

export const toPublicUser = (user) => ({
  id: String(user._id),
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  role: user.role,
  ...(user.organizationName ? { organizationName: user.organizationName } : {}),
});

export const register = async ({ firstName, lastName, email, password, role, organizationName }) => {
  if (await User.exists({ email })) {
    throw httpError(409, "Un compte existe déjà avec cet email");
  }

  const passwordHash = await argon2.hash(password);

  try {
    return await User.create({ firstName, lastName, email, passwordHash, role, organizationName });
  } catch (err) {
    if (err?.code === 11000) throw httpError(409, "Un compte existe déjà avec cet email");
    throw err;
  }
};

export const login = async (email, password) => {
  const user = await User.findOne({ email }).select("+passwordHash");
  const valid = await argon2.verify(user?.passwordHash, password);

  if (!user || !valid) {
    throw httpError(401, "Email ou mot de passe incorrect");
  }
  return user;
};

export const findUserById = (id) => User.findById(id);
