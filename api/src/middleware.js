export const validateRequest = (schema) => {
  return async (ctx, next) => {
    const result = schema.safeParse(ctx.request.body);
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
