namespace EventPlatform.Application.Features.Halls;

public static class HallItemTypes
{
    public static bool IsTable(this HallItemType type) =>
        type is HallItemType.RoundTable or HallItemType.SquareTable or HallItemType.LongTable;

    // A table is found by its label; "other" has no meaning without one.
    public static bool RequiresLabel(this HallItemType type) => type.IsTable() || type == HallItemType.Other;
}
