import mongoose from "mongoose";

export const validateRequest = (schema) => {
  return async (ctx, next) => {
    const result = schema.safeParse(ctx.request.body ?? {});
    if (result.success) {
      ctx.request.body = result.data;
      await next();
    } else {
      ctx.status = 400;
      ctx.body = {
        message: "Données invalides",
        errors: result.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      };
    }
  };
};

export const errorHandler = async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    if (err instanceof mongoose.Error.ValidationError) {
      ctx.status = 400;
      ctx.body = {
        message: "Données invalides",
        errors: Object.values(err.errors).map((e) => ({ path: e.path, message: e.message })),
      };
      return;
    }

    ctx.status = err.statusCode || err.status || 500;
    ctx.body = {
      message: ctx.status < 500 || err.expose ? err.message : "Erreur interne du serveur",
    };
    if (ctx.status >= 500) console.error(err);
  }
};
