namespace RandomTaskTrack.Data.Dtos.Plants;

public class PlantSearchDto
{
    public Guid Id { get; set; }
    public string Query { get; set; } = "";
    public DateTime? AskedAt { get; set; }
    public string? Model { get; set; }
    public DateTime CreatedAt { get; set; }

    /// <summary>What it found, best first. Those that are wanted or owned by now too.</summary>
    public List<PlantDto> Plants { get; set; } = new();
}
