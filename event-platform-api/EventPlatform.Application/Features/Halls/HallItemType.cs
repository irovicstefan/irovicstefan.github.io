namespace EventPlatform.Application.Features.Halls;

// What stands on a cell of the hall grid (plan 8.5): tables guests sit at, and landmarks that help
// to find one's way and have no seats (a buffet is a landmark, not a table). A long table is
// horizontal or vertical by its width and height. Stored by name, so a new value needs no migration.
public enum HallItemType
{
    RoundTable = 1,
    SquareTable = 2,
    LongTable = 3,
    Entrance = 10,
    Stage = 11,
    Bar = 12,
    DanceFloor = 13,
    Pillar = 14,
    Buffet = 15,
    // Anything else in the hall (sweets table, DJ, photo corner), named by its label.
    Other = 16
}
