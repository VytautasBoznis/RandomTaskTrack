namespace RandomTaskTrack.Data.Models.Enums;

/// <summary>
/// Matches ck_plant_plants_kind. A packet becomes a Plant when it comes up —
/// one column change, keeping the photos and the tasks it already has. So does a
/// Wanted one when it is bought, and until then it has no care and no check-ins.
/// </summary>
public enum PlantKind
{
    Plant = 1,
    SeedPacket = 2,
    Wanted = 3
}
