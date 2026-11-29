using System.Globalization;
using EventPlatform.Application.Results;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Localization;

namespace EventPlatform.Api.Errors;

internal sealed class ApiExceptionHandler(ILogger<ApiExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        if (context.RequestAborted.IsCancellationRequested)
            return true;

        logger.LogError(exception, "Unhandled request error. Trace ID: {TraceId}", context.TraceIdentifier);
        // The exception unwinds the request localization middleware before reaching this handler.
        CultureInfo.CurrentUICulture = context.Features.Get<IRequestCultureFeature>()?.RequestCulture.UICulture
            ?? CultureInfo.GetCultureInfo("en");
        await ApiProblems.WriteAsync(context, AppErrors.Unexpected);
        return true;
    }
}
