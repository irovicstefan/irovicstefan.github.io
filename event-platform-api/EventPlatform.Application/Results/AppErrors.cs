namespace EventPlatform.Application.Results;

public static class AppErrors
{
    public static readonly AppError InvalidRequest = new(AppErrorKind.Validation, "INVALID_REQUEST");
    public static readonly AppError InvalidAntiforgery = new(AppErrorKind.Validation, "INVALID_XSRF_TOKEN");
    public static readonly AppError MethodNotAllowed = new(AppErrorKind.Validation, "METHOD_NOT_ALLOWED");
    public static readonly AppError RequestRejected = new(AppErrorKind.Validation, "REQUEST_REJECTED");
    public static readonly AppError AuthenticationRequired = new(AppErrorKind.Unauthorized, "AUTH_REQUIRED");
    public static readonly AppError AccessDenied = new(AppErrorKind.Forbidden, "ACCESS_DENIED");
    public static readonly AppError AccountDisabled = new(AppErrorKind.Forbidden, "ACCOUNT_DISABLED");
    public static readonly AppError EmailUnverified = new(AppErrorKind.Forbidden, "EMAIL_UNVERIFIED");
    public static readonly AppError AuthFailed = new(AppErrorKind.Unauthorized, "AUTH_FAILED");
    public static readonly AppError AuthCancelled = new(AppErrorKind.Unauthorized, "AUTH_CANCELLED");
    public static readonly AppError NotFound = new(AppErrorKind.NotFound, "RESOURCE_NOT_FOUND");
    public static readonly AppError VenueMemberUnavailable = new(AppErrorKind.Conflict, "VENUE_MEMBER_UNAVAILABLE");
    public static readonly AppError VenueLastOwner = new(AppErrorKind.Conflict, "VENUE_LAST_OWNER");
    public static readonly AppError AdminSelfChange = new(AppErrorKind.Conflict, "ADMIN_SELF_CHANGE");
    public static readonly AppError VenueUnavailable = new(AppErrorKind.Conflict, "VENUE_UNAVAILABLE");
    public static readonly AppError VenueHasEvents = new(AppErrorKind.Conflict, "VENUE_HAS_EVENTS");
    public static readonly AppError EventHasOwner = new(AppErrorKind.Conflict, "EVENT_HAS_OWNER");
    public static readonly AppError EventLastOwner = new(AppErrorKind.Conflict, "EVENT_LAST_OWNER");
    public static readonly AppError InvitationUnavailable = new(AppErrorKind.Conflict, "INVITATION_UNAVAILABLE");
    public static readonly AppError HallLimitReached = new(AppErrorKind.Conflict, "HALL_LIMIT_REACHED");
    public static readonly AppError HallChanged = new(AppErrorKind.Conflict, "HALL_CHANGED");
    public static readonly AppError TeamLimitReached = new(AppErrorKind.Conflict, "TEAM_LIMIT_REACHED");
    public static readonly AppError InvitationDailyLimit = new(AppErrorKind.RateLimited, "INVITATION_DAILY_LIMIT");
    public static readonly AppError AuthUnavailable = new(AppErrorKind.Unavailable, "AUTH_UNAVAILABLE");
    public static readonly AppError Unexpected = new(AppErrorKind.Unexpected, "UNEXPECTED_ERROR");
}
