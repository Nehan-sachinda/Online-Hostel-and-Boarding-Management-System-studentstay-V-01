import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationChain } from 'express-validator';

type ValidateReturn = (req: Request, res: Response, next: NextFunction) => Promise<void> | void;

const sendValidationError = (req: Request, res: Response, next: NextFunction): void => {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    next();
    return;
  }

  const extractedErrors = errors.array().map((err) => ({
    field: err.type === 'field' ? err.path : 'unknown',
    message: err.msg,
  }));

  res.status(400).json({
    success: false,
    error: 'Validation failed',
    details: extractedErrors,
  });
};

/**
 * Supports both usages:
 * 1) router.post('/x', validate([body('a')...]), handler)
 * 2) router.post('/x', [body('a')...], validate, handler)  // legacy
 */
export const validate = (arg1: ValidationChain[] | Request, arg2?: Response, arg3?: NextFunction): ValidateReturn => {
  // Usage 1: validate([ ...chains ])
  if (Array.isArray(arg1)) {
    const validations = arg1;
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      await Promise.all(validations.map((validation) => validation.run(req)));
      sendValidationError(req, res, next);
    };
  }

  // Usage 2: validate(req, res, next) where chains ran earlier in the middleware chain.
  const req = arg1;
  const res = arg2!;
  const next = arg3!;
  sendValidationError(req, res, next);
  return;
};
