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

        // The exception unwinds the request localization middleware before reaching this handler.
        CultureInfo.CurrentUICulture = context.Features.Get<IRequestCultureFeature>()?.RequestCulture.UICulture
            ?? CultureInfo.GetCultureInfo("en");

        // A request the server refused to read (e.g. 413, a body over the size limit) is the client's
        // problem, not an error of ours.
        if (exception is BadHttpRequestException rejected)
        {
            logger.LogInformation("Request rejected with {StatusCode}: {Reason}", rejected.StatusCode, rejected.Message);
            await ApiProblems.WriteAsync(context, ApiProblems.ForStatus(rejected.StatusCode), rejected.StatusCode);
            return true;
        }

        logger.LogError(exception, "Unhandled request error. Trace ID: {TraceId}", context.TraceIdentifier);
        await ApiProblems.WriteAsync(context, AppErrors.Unexpected);
        return true;
    }
}
