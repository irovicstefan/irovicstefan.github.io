using EventPlatform.Api.Errors;
using EventPlatform.Application.Features.Venues;
using EventPlatform.Application.Results;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Security;

// Resource-based authorization of the venue portal routes (/api/venues/{venueId}/...). A venue the
// account is not a member of is reported as not found, so other venues are not revealed; a member
// without the required role gets 403.
public sealed class VenueAccess(VenueService venues, CurrentAccount account, IAuthorizationService authorization)
{
    // The refusal to return instead of the action's result, or null when the account may go on.
    public async Task<ObjectResult?> DenyAsync(ControllerBase controller, Guid venueId, string policy, CancellationToken cancellationToken) =>
        (await AuthorizeAsync(controller, venueId, policy, cancellationToken)).Denied;

    // The venue with the account's role in it, or the refusal.
    public async Task<(VenueSummary? Venue, ObjectResult? Denied)> AuthorizeAsync(
        ControllerBase controller, Guid venueId, string policy, CancellationToken cancellationToken)
    {
        var venue = await venues.GetAsync(account.Id, venueId, cancellationToken);
        if (!venue.IsSuccess || !(await authorization.AuthorizeAsync(controller.User, venue.Value, ApiAuthorization.ReadVenue)).Succeeded)
            return (null, ApiProblems.ToActionResult(controller.HttpContext, AppErrors.NotFound));

        return (await authorization.AuthorizeAsync(controller.User, venue.Value, policy)).Succeeded
            ? (venue.Value, null)
            : (null, ApiProblems.ToActionResult(controller.HttpContext, AppErrors.AccessDenied));
    }
}
