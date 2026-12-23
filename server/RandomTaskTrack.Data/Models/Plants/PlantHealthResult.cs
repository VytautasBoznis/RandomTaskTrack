namespace RandomTaskTrack.Data.Models.Plants;

public class PlantHealthResult
{
    public PlantHealthAnalysis Analysis { get; set; } = new();

    /// <summary>Which model answered. Stored on the check for attribution.</summary>
    public string Model { get; set; } = "";
}
