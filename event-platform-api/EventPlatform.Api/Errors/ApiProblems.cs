using System.Diagnostics;
using System.Globalization;
using EventPlatform.Api.Resources;
using EventPlatform.Application.Results;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Localization;

namespace EventPlatform.Api.Errors;

internal static class ApiProblems
{
    internal static ObjectResult ToActionResult(HttpContext context, AppError error)
    {
        var problem = Create(context, error);
        return new ObjectResult(problem) { StatusCode = problem.Status, ContentTypes = { "application/problem+json" } };
    }

    internal static ActionResult<T> ToActionResult<T>(this Result<T> result, ControllerBase controller) where T : notnull =>
        result.IsSuccess ? controller.Ok(result.Value) : ToActionResult(controller.HttpContext, result.Error);

    internal static ActionResult ToActionResult(this Result result, ControllerBase controller) =>
        result.IsSuccess ? controller.NoContent() : ToActionResult(controller.HttpContext, result.Error);

    internal static Task WriteAsync(HttpContext context, AppError error, int? status = null)
    {
        var problem = Create(context, error, status);
        context.Response.StatusCode = problem.Status!.Value;
        context.Response.Headers.CacheControl = "no-store";
        return context.Response.WriteAsJsonAsync(problem, options: null, contentType: "application/problem+json", cancellationToken: context.RequestAborted);
    }

    internal static AppError ForStatus(int status) => status switch
    {
        400 => AppErrors.InvalidRequest,
        401 => AppErrors.AuthenticationRequired,
        403 => AppErrors.AccessDenied,
        404 => AppErrors.NotFound,
        405 => AppErrors.MethodNotAllowed,
        >= 400 and < 500 => AppErrors.RequestRejected,
        _ => AppErrors.Unexpected
    };

    private static ProblemDetails Create(HttpContext context, AppError error, int? status = null)
    {
        var messages = context.RequestServices.GetRequiredService<IStringLocalizer<ProblemMessages>>();
        var fallbackCode = error.Kind == AppErrorKind.Validation ? AppErrors.InvalidRequest.Code : AppErrors.Unexpected.Code;
        var problem = new ProblemDetails
        {
            Status = status ?? (error.Kind switch
            {
                AppErrorKind.Validation => 400,
                AppErrorKind.Unauthorized => 401,
                AppErrorKind.Forbidden => 403,
                AppErrorKind.NotFound => 404,
                AppErrorKind.Conflict => 409,
                AppErrorKind.RateLimited => 429,
                AppErrorKind.Unavailable => 503,
                _ => 500
            }),
            Title = GetMessage(messages, error.Code, fallbackCode, "Title"),
            Detail = GetMessage(messages, error.Code, fallbackCode, "Detail"),
            Extensions = { ["code"] = error.Code, ["traceId"] = Activity.Current?.Id ?? context.TraceIdentifier }
        };
        if (error.RetryAfter is { } retryAfter)
        {
            var seconds = (int)Math.Ceiling(Math.Max(1, retryAfter.TotalSeconds));
            problem.Extensions["retryAfterSeconds"] = seconds;
            context.Response.Headers.RetryAfter = seconds.ToString(CultureInfo.InvariantCulture);
        }
        return problem;
    }

    private static string GetMessage(IStringLocalizer<ProblemMessages> messages, string code, string fallbackCode, string part)
    {
        var message = messages[$"{code}_{part}"];
        return message.ResourceNotFound ? messages[$"{fallbackCode}_{part}"].Value : message.Value;
    }
}
