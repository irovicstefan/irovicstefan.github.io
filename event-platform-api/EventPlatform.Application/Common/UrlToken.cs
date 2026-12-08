using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;

namespace EventPlatform.Application.Common;

// 256 random bits as base64url (URL-safe, 43 characters), for invitation and sign-in links. The token
// is a bearer secret, so only its hash is stored; a fast hash is enough because the token is not
// guessable like a password.
public static class UrlToken
{
    private const int TokenBytes = 32;
    private const int TokenLength = 43;

    public static (string Token, byte[] Hash) Create()
    {
        var token = Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(TokenBytes));
        return (token, ComputeHash(token));
    }

    // Null for anything that cannot be a token, so malformed input never reaches the database.
    public static byte[]? TryHash(string token) =>
        token.Length == TokenLength && Base64Url.IsValid(token) ? ComputeHash(token) : null;

    private static byte[] ComputeHash(string token) => SHA256.HashData(Encoding.ASCII.GetBytes(token));
}
