namespace EventPlatform.Application.Features.Auth;

public interface IAuthEventStore
{
    Task AddAsync(AuthEvent item, CancellationToken cancellationToken);
    // Events of one kind for an address since a moment, and the latest of them (address locking).
    Task<(int Count, DateTimeOffset? Latest)> SummarizeAsync(string email, AuthEventKind kind, DateTimeOffset since, CancellationToken cancellationToken);
}
