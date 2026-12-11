namespace EventPlatform.Application.Features.Halls;

// What makes a scheme valid (plan 8.5). The editor prevents these mistakes as well; the API checks
// them again, because a scheme is saved as a whole.
public static class HallLayoutRules
{
    public static bool IsValidGrid(int columns, int rows) =>
        columns is >= Hall.MinGridSize and <= Hall.MaxGridSize && rows is >= Hall.MinGridSize and <= Hall.MaxGridSize;

    // Normalizes the labels (trimmed, blank landmark labels missing) and checks every item and the
    // scheme: inside the grid, no overlaps, a label where the type needs one, unique table labels,
    // table sizes and seats in range.
    public static IReadOnlyList<HallLayoutItem>? TryNormalize(
        int columns, int rows, IReadOnlyList<HallLayoutItem> items, int itemLimit)
    {
        if (!IsValidGrid(columns, rows) || items.Count > itemLimit)
            return null;

        var normalized = new List<HallLayoutItem>(items.Count);
        var occupied = new bool[columns, rows];
        var ids = new HashSet<Guid>();
        var labels = new HashSet<string>(StringComparer.CurrentCultureIgnoreCase);
        foreach (var item in items)
        {
            var label = string.IsNullOrWhiteSpace(item.Label) ? null : item.Label.Trim();
            var isTable = item.Type.IsTable();
            if (!Enum.IsDefined(item.Type) || (item.Id is { } id && !ids.Add(id)) || label?.Length > HallItem.MaxLabelLength)
                return null;
            if (label is null && item.Type.RequiresLabel())
                return null;
            if (item.Width < 1 || item.Height < 1 || item.X < 0 || item.Y < 0 ||
                item.X + item.Width > columns || item.Y + item.Height > rows)
                return null;
            if (isTable)
            {
                if (!labels.Add(label!) || item.MaxSeats is not (>= 1 and <= HallItem.MaxSeatsPerTable) ||
                    item.Width > HallItem.MaxTableSize || item.Height > HallItem.MaxTableSize ||
                    (item.Type is HallItemType.RoundTable or HallItemType.SquareTable && item.Width != item.Height))
                    return null;
            }
            else if (item.MaxSeats is not null || item.IsSpecial)
            {
                return null;
            }

            for (var x = item.X; x < item.X + item.Width; x++)
            for (var y = item.Y; y < item.Y + item.Height; y++)
            {
                if (occupied[x, y])
                    return null;
                occupied[x, y] = true;
            }

            normalized.Add(item with { Label = label });
        }

        return normalized;
    }
}
