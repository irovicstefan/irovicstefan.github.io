namespace EventPlatform.Application.Features.Venues;

// The part of a venue profile its owners maintain (plan 8.2 VEN-01). Every field is optional: blank
// text is stored as missing, and the e-mail address only has to look like one.
public sealed record VenueProfileDetails(string? Address, string? Phone, string? Email, string? Description, string? ArrivalInfo)
{
    public static VenueProfileDetails? TryNormalize(
        string? address, string? phone, string? email, string? description, string? arrivalInfo)
    {
        var details = new VenueProfileDetails(Clean(address), Clean(phone), Clean(email), Clean(description), Clean(arrivalInfo));
        return Fits(details.Address, VenueOrganization.MaxAddressLength) &&
            Fits(details.Phone, VenueOrganization.MaxPhoneLength) &&
            Fits(details.Email, VenueOrganization.MaxEmailLength) &&
            Fits(details.Description, VenueOrganization.MaxDescriptionLength) &&
            Fits(details.ArrivalInfo, VenueOrganization.MaxArrivalInfoLength) &&
            (details.Email is null || LooksLikeEmail(details.Email))
            ? details
            : null;
    }

    public void ApplyTo(VenueOrganization venue)
    {
        venue.Address = Address;
        venue.Phone = Phone;
        venue.Email = Email;
        venue.Description = Description;
        venue.ArrivalInfo = ArrivalInfo;
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static bool Fits(string? value, int maxLength) => value is null || value.Length <= maxLength;

    private static bool LooksLikeEmail(string value) =>
        !value.Any(char.IsWhiteSpace) && value.IndexOf('@') is > 0 and var at && at < value.Length - 1;
}
