namespace RandomTaskTrack.Data.Models.ConfigurationOptions;

/// <summary>Keys for the plant databases that want one. Without it a database is
/// not asked, and the finder works with the rest.</summary>
public class PlantDatabaseOptions
{
    public string PerenualKey { get; set; } = "";
    public string PlantbookKey { get; set; } = "";
}
