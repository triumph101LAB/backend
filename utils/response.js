// Centralized success/error response helpers
// Keeps controllers concise and enforces consistent shape.
module.exports.success = (res, data = {}, statusCode = 200) => {
  return res.status(statusCode).json({ status: 'success', data });
};

module.exports.fail = (res, message = 'error', statusCode = 400, meta = {}) => {
  return res.status(statusCode).json({ status: 'fail', message, ...meta });
};