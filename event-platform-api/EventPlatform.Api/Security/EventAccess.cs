using EventPlatform.Api.Errors;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Results;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Security;

// Resource-based authorization of the event portal routes (/api/events/{eventId}/...). An event the
// account is not a member of is reported as not found, so other events are not revealed; a member
// without the required role gets 403.
public sealed class EventAccess(EventService events, CurrentAccount account, IAuthorizationService authorization)
{
    // The refusal to return instead of the action's result, or null when the account may go on.
    public async Task<ObjectResult?> DenyAsync(ControllerBase controller, Guid eventId, string policy, CancellationToken cancellationToken) =>
        (await AuthorizeAsync(controller, eventId, policy, cancellationToken)).Denied;

    // The event with the account's role in it, or the refusal.
    public async Task<(EventSummary? Event, ObjectResult? Denied)> AuthorizeAsync(
        ControllerBase controller, Guid eventId, string policy, CancellationToken cancellationToken)
    {
        var item = await events.GetAsync(account.Id, eventId, cancellationToken);
        if (!item.IsSuccess || !(await authorization.AuthorizeAsync(controller.User, item.Value, ApiAuthorization.ReadEvent)).Succeeded)
            return (null, ApiProblems.ToActionResult(controller.HttpContext, AppErrors.NotFound));

        return (await authorization.AuthorizeAsync(controller.User, item.Value, policy)).Succeeded
            ? (item.Value, null)
            : (null, ApiProblems.ToActionResult(controller.HttpContext, AppErrors.AccessDenied));
    }
}
