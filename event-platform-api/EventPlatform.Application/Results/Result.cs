namespace EventPlatform.Application.Results;

public sealed class Result<T> where T : notnull
{
    private readonly T? _value;
    private readonly AppError? _error;

    private Result(T value) => _value = value;
    private Result(AppError error) => _error = error;

    public bool IsSuccess => _error is null;
    public T Value => IsSuccess ? _value! : throw new InvalidOperationException("The result failed.");
    public AppError Error => _error ?? throw new InvalidOperationException("The result succeeded.");

    public static Result<T> Success(T value) => new(value);
    public static Result<T> Failure(AppError error) => new(error);
}

// Outcome of an operation without a response body.
public sealed class Result
{
    private static readonly Result Succeeded = new(null);
    private readonly AppError? _error;

    private Result(AppError? error) => _error = error;

    public bool IsSuccess => _error is null;
    public AppError Error => _error ?? throw new InvalidOperationException("The result succeeded.");

    public static Result Success() => Succeeded;
    public static Result Failure(AppError error) => new(error);
}
