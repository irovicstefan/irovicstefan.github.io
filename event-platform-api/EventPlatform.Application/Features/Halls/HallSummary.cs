namespace EventPlatform.Application.Features.Halls;

// A hall in the venue's list; the capacity is the sum of the tables' most seats.
public sealed record HallSummary(
    Guid Id, string Name, string? Level, bool IsStepFree, int Columns, int Rows, int TableCount, int SeatCapacity);
