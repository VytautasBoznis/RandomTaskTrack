namespace RandomTaskTrack.Data.Models.Plants;

/// <summary>Who the plant can hurt. All three are always answered, if only with
/// "unknown".</summary>
public class PlantWarnings
{
    public PlantHarm Cats { get; set; } = new();
    public PlantHarm Dogs { get; set; } = new();
    public PlantHarm People { get; set; } = new();
}

public class PlantHarm
{
    public const string UNKNOWN = "unknown";

    /// <summary>"none", "mild", "serious", "deadly" or "unknown". "none" means a
    /// source says so, not that nothing was found.</summary>
    public string Severity { get; set; } = UNKNOWN;

    /// <summary>How it gets hurt and what happens: "Eaten: burning mouth, drooling."</summary>
    public string How { get; set; } = "";
}
