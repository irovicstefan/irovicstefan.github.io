namespace EventPlatform.Application.Features.Halls;

public static class HallItemTypes
{
    // The one list of table types; queries use it directly, because IsTable() cannot be translated to SQL.
    public static readonly IReadOnlyList<HallItemType> Tables = [HallItemType.RoundTable, HallItemType.SquareTable, HallItemType.LongTable];

    public static bool IsTable(this HallItemType type) => Tables.Contains(type);

    // A table is found by its label; "other" has no meaning without one.
    public static bool RequiresLabel(this HallItemType type) => type.IsTable() || type == HallItemType.Other;
}
