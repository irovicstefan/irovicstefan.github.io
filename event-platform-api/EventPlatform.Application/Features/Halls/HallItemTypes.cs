namespace EventPlatform.Application.Features.Halls;

public static class HallItemTypes
{
    public static bool IsTable(this HallItemType type) =>
        type is HallItemType.RoundTable or HallItemType.SquareTable or HallItemType.LongTable;
}
