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
    public async Task<ObjectResult?> DenyAsync(ControllerBase controller, Guid venueId, string policy, CancellationToken cancellationToken)
    {
        var venue = await venues.GetAsync(account.Id, venueId, cancellationToken);
        if (!venue.IsSuccess || !(await authorization.AuthorizeAsync(controller.User, venue.Value, ApiAuthorization.ReadVenue)).Succeeded)
            return ApiProblems.ToActionResult(controller.HttpContext, AppErrors.NotFound);

        return (await authorization.AuthorizeAsync(controller.User, venue.Value, policy)).Succeeded
            ? null
            : ApiProblems.ToActionResult(controller.HttpContext, AppErrors.AccessDenied);
    }
}
