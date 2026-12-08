namespace EventPlatform.Application.Features.Halls;

// The descriptive data of a hall; blank optional text is stored as missing.
public sealed record HallDetails(string Name, string? Level, bool IsStepFree, string? Notes)
{
    public static HallDetails? TryNormalize(string? name, string? level, bool isStepFree, string? notes)
    {
        var details = new HallDetails(name?.Trim() ?? "", Clean(level), isStepFree, Clean(notes));
        return details.Name.Length is > 0 and <= Hall.MaxNameLength &&
            (details.Level?.Length ?? 0) <= Hall.MaxLevelLength &&
            (details.Notes?.Length ?? 0) <= Hall.MaxNotesLength
            ? details
            : null;
    }

    public void ApplyTo(Hall hall)
    {
        hall.Name = Name;
        hall.Level = Level;
        hall.IsStepFree = IsStepFree;
        hall.Notes = Notes;
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
