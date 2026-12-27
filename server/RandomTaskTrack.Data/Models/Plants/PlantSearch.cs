namespace RandomTaskTrack.Data.Models.Plants;

/// <summary>One question to the plant finder. What it found are plants with its id.</summary>
public class PlantSearch
{
    public Guid Id { get; set; }
    public string Query { get; set; } = "";

    /// <summary>Null until the AI has answered.</summary>
    public DateTime? AskedAt { get; set; }

    public string? Model { get; set; }
    public DateTime CreatedAt { get; set; }
}
