namespace EventPlatform.Application.Features.Auth;

// Email addresses as account identities: trimmed and lower-cased, so one mailbox is one account
// however it is typed. Only the shape is checked; owning the address is proven by the sign-in code.
public static class EmailAddresses
{
    // RFC 5321 limit of a forward path.
    public const int MaxLength = 254;

    public static string? TryNormalize(string? value)
    {
        var email = value?.Trim().ToLowerInvariant();
        if (string.IsNullOrEmpty(email) || email.Length > MaxLength || email.Any(char.IsWhiteSpace))
            return null;

        var at = email.LastIndexOf('@');
        return at > 0 && at < email.Length - 1 && email.IndexOf('@') == at && email[(at + 1)..].Contains('.') ? email : null;
    }

    // A hint that lets the owner of a normalized address recognize it without revealing it to others
    // ("a•••@gmail.com"), for pages that anyone with a link can open.
    public static string Mask(string email)
    {
        var at = email.LastIndexOf('@');
        return at > 0 ? $"{email[0]}•••{email[at..]}" : "•••";
    }
}
