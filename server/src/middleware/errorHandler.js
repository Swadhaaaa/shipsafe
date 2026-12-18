import mongoose from 'mongoose';

export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function notFound(req, res, next) {
  next(new HttpError(404, `No route for ${req.method} ${req.path}`));
}

// Every error ends up here. Express 5 also forwards errors from async handlers.
// Express recognises an error handler by its four parameters, so "next" must stay.
export function errorHandler(error, req, res, next) {
  if (error instanceof mongoose.Error.ValidationError) {
    const fields = Object.fromEntries(Object.entries(error.errors).map(([key, item]) => [key, item.message]));
    return res.status(400).json({ message: 'Check the highlighted fields.', fields });
  }
  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: 'That ID is not valid.' });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'The request is not valid JSON.' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'That file is too large. The limit is 200 KB.' });
  }
  if (error instanceof HttpError) {
    return res.status(error.status).json({ message: error.message, fields: error.fields });
  }
  console.error(error);
  return res.status(500).json({ message: 'Something failed on the server. Try again.' });
}
