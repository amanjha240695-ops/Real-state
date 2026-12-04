import { ApiError } from '../utils/ApiError.js';

export const validate = (schema) => (req, res, next) => {
  try {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!result.success) {
      const errorMessages = result.error.issues.map(
        (issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`
      );
      return next(new ApiError(400, 'Validation Error', errorMessages));
    }

    // Safely update body with parsed/sanitized values
    if (result.data.body) {
      req.body = result.data.body;
    }

    next();
  } catch (err) {
    next(new ApiError(400, 'Invalid request data', [err.message]));
  }
};