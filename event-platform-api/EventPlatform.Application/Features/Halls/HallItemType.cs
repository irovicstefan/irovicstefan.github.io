namespace EventPlatform.Application.Features.Halls;

// What stands on a cell of the hall grid (plan 8.5): tables guests sit at, and landmarks that help
// to find one's way. A long table is horizontal or vertical by its width and height.
public enum HallItemType
{
    RoundTable = 1,
    SquareTable = 2,
    LongTable = 3,
    Entrance = 10,
    Stage = 11,
    Bar = 12,
    DanceFloor = 13,
    Pillar = 14
}
