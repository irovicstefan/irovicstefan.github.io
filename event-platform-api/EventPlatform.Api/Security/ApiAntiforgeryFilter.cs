using EventPlatform.Api.Errors;
using EventPlatform.Application.Results;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Mvc.Filters;

namespace EventPlatform.Api.Security;

internal sealed class ApiAntiforgeryFilter(IAntiforgery antiforgery) : IAsyncAuthorizationFilter
{
    public async Task OnAuthorizationAsync(AuthorizationFilterContext context)
    {
        var request = context.HttpContext.Request;
        if (context.HttpContext.User.Identity?.IsAuthenticated != true ||
            !(HttpMethods.IsPost(request.Method) || HttpMethods.IsPut(request.Method) || HttpMethods.IsPatch(request.Method) || HttpMethods.IsDelete(request.Method)))
            return;

        if (!await antiforgery.IsRequestValidAsync(context.HttpContext))
            context.Result = ApiProblems.ToActionResult(context.HttpContext, AppErrors.InvalidAntiforgery);
    }
}
