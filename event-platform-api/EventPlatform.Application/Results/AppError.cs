namespace EventPlatform.Application.Results;

// RetryAfter: when a refused request may be repeated (rate limits), sent as Retry-After and
// `retryAfterSeconds` so the app can say how long to wait.
public sealed record AppError(AppErrorKind Kind, string Code, TimeSpan? RetryAfter = null);
