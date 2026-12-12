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
    public static readonly AppError SignInCodeInvalid = new(AppErrorKind.Validation, "SIGN_IN_CODE_INVALID");
    public static readonly AppError SignInLinkInvalid = new(AppErrorKind.Validation, "SIGN_IN_LINK_INVALID");
    public static readonly AppError SignInBotCheck = new(AppErrorKind.Validation, "SIGN_IN_BOT_CHECK");
    public static readonly AppError SignInLocked = new(AppErrorKind.RateLimited, "SIGN_IN_LOCKED");
    public static readonly AppError SignInTooSoon = new(AppErrorKind.RateLimited, "SIGN_IN_TOO_SOON");
    public static readonly AppError RateLimited = new(AppErrorKind.RateLimited, "RATE_LIMITED");
    public static readonly AppError SignInRateLimited = new(AppErrorKind.RateLimited, "SIGN_IN_RATE_LIMITED");
    public static readonly AppError EmailUnavailable = new(AppErrorKind.Unavailable, "EMAIL_UNAVAILABLE");
    public static readonly AppError NotFound = new(AppErrorKind.NotFound, "RESOURCE_NOT_FOUND");
    public static readonly AppError VenueMemberUnavailable = new(AppErrorKind.Conflict, "VENUE_MEMBER_UNAVAILABLE");
    public static readonly AppError VenueLastOwner = new(AppErrorKind.Conflict, "VENUE_LAST_OWNER");
    public static readonly AppError AdminSelfChange = new(AppErrorKind.Conflict, "ADMIN_SELF_CHANGE");
    public static readonly AppError VenueUnavailable = new(AppErrorKind.Conflict, "VENUE_UNAVAILABLE");
    public static readonly AppError VenueHasEvents = new(AppErrorKind.Conflict, "VENUE_HAS_EVENTS");
    public static readonly AppError EventHasOwner = new(AppErrorKind.Conflict, "EVENT_HAS_OWNER");
    public static readonly AppError EventLastOwner = new(AppErrorKind.Conflict, "EVENT_LAST_OWNER");
    public static readonly AppError InvitationUnavailable = new(AppErrorKind.Conflict, "INVITATION_UNAVAILABLE");
    public static readonly AppError InvitationWrongAccount = new(AppErrorKind.Forbidden, "INVITATION_WRONG_ACCOUNT");
    public static readonly AppError HallLimitReached = new(AppErrorKind.Conflict, "HALL_LIMIT_REACHED");
    public static readonly AppError HallChanged = new(AppErrorKind.Conflict, "HALL_CHANGED");
    public static readonly AppError EventLayoutChanged = new(AppErrorKind.Conflict, "EVENT_LAYOUT_CHANGED");
    public static readonly AppError EventLayoutHasGuests = new(AppErrorKind.Conflict, "EVENT_LAYOUT_HAS_GUESTS");
    public static readonly AppError TableHasGuests = new(AppErrorKind.Conflict, "TABLE_HAS_GUESTS");
    public static readonly AppError TableUnused = new(AppErrorKind.Conflict, "TABLE_UNUSED");
    public static readonly AppError GuestLimitReached = new(AppErrorKind.Conflict, "GUEST_LIMIT_REACHED");
    public static readonly AppError TeamLimitReached = new(AppErrorKind.Conflict, "TEAM_LIMIT_REACHED");
    public static readonly AppError TeamMemberExists = new(AppErrorKind.Conflict, "TEAM_MEMBER_EXISTS");
    public static readonly AppError TeamOwnRole = new(AppErrorKind.Conflict, "TEAM_OWN_ROLE");
    public static readonly AppError InvitationDailyLimit = new(AppErrorKind.RateLimited, "INVITATION_DAILY_LIMIT");
    public static readonly AppError Unexpected = new(AppErrorKind.Unexpected, "UNEXPECTED_ERROR");
}
