namespace RandomTaskTrack.Data.Models.Plants;

/// <summary>How hard it is to get one, in the country in Settings.</summary>
public class PlantAvailability
{
    /// <summary>"easy", "medium", "hard" or "theoretical".</summary>
    public string Level { get; set; } = "";

    public string Reason { get; set; } = "";
}
