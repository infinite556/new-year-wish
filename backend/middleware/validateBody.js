import AppError from "../utils/appError.js";

export const validateBody = (schema) => (req, _res, next) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return next(new AppError(parsed.error.issues[0]?.message || "Invalid request data.", 400));
  }
  req.body = parsed.data;
  return next();
};
