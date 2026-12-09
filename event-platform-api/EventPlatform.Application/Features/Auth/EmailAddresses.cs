using System.Text.RegularExpressions;

namespace EventPlatform.Application.Features.Auth;

// Email addresses as account identities: trimmed and lower-cased, so one mailbox is one account
// however it is typed. The shape is checked strictly enough that the mail service delivers to exactly
// this address (no trailing dot, no empty or quoted parts); owning it is proven by the sign-in code.
// The web app's `emailAddress` validator follows the same rules.
public static partial class EmailAddresses
{
    // RFC 5321 limit of a forward path.
    public const int MaxLength = 254;
    private const int MaxLocalPartLength = 64;

    public static string? TryNormalize(string? value)
    {
        var email = value?.Trim().ToLowerInvariant();
        return email is not null && IsValid(email) ? email : null;
    }

    // An address as typed (e.g. a venue's contact address): a dot-atom local part and a domain of at
    // least two labels, the last one starting with a letter.
    public static bool IsValid(string email)
    {
        var at = email.LastIndexOf('@');
        return email.Length <= MaxLength && at is > 0 and <= MaxLocalPartLength && Address().IsMatch(email);
    }

    // Local part: dot-separated atoms of RFC 5322 atext. Domain: labels of letters, digits and inner
    // hyphens (international letters allowed; the mailer converts them).
    [GeneratedRegex(
        @"^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?\.)+\p{L}(?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?$",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex Address();

    // A hint that lets the owner of a normalized address recognize it without revealing it to others
    // ("a•••@gmail.com"), for pages that anyone with a link can open.
    public static string Mask(string email)
    {
        var at = email.LastIndexOf('@');
        return at > 0 ? $"{email[0]}•••{email[at..]}" : "•••";
    }
}
