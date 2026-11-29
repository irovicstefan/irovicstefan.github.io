namespace EventPlatform.Application.Results;

public sealed record AppError(AppErrorKind Kind, string Code);
