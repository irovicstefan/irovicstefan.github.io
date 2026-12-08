namespace EventPlatform.Application.Features.Halls;

// A table or landmark as the scheme editor reads and saves it. A new item has no id yet.
public sealed record HallLayoutItem(
    Guid? Id, HallItemType Type, string? Label, int X, int Y, int Width, int Height, int? MaxSeats, bool IsSpecial);
