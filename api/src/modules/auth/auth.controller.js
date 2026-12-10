import { RegisterUserSchema } from "./auth.request.js";

export const login = async (ctx) => {
  const { email, password } = ctx.request.body;

  // todo : rajouter le jwt dans la réponse
  ctx.ok();
};

export const register = async (ctx) => {
  const { firstname, lastname, email, password, role, organizationName } =
    ctx.request.body;

  // todo : rajouter le jwt dans la réponse
  ctx.ok();
};
