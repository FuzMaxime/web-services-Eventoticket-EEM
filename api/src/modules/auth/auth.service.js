import { User } from "./user.model.js";

export const login = async (email, password) => {};

export const register = async (
  firstname,
  lastname,
  email,
  password,
  role,
  organizationName,
) => {
  const passwordHash = await argon2.hash(password);

  const createdUser = new User({
    firstname,
    lastname,
    email,
    passwordHash,
    role,
    organizationName,
  });

  await createdUser.save();
};
