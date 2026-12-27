namespace RandomTaskTrack.Data.Models.Projects;

/// <summary>What the AI says it takes, with its short ids turned back into real ones.</summary>
public class NeedsAnswer
{
    public string Summary { get; set; } = "";

    /// <summary>
    /// In order. Id is the need it already was, or empty for a new one, and
    /// GearId what the AI matched it with.
    /// </summary>
    public List<Need> Needs { get; set; } = new();

    /// <summary>Which model answered. Stored with the answer for attribution.</summary>
    public string Model { get; set; } = "";
}
