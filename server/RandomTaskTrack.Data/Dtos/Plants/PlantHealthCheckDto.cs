using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Plants;

namespace RandomTaskTrack.Data.Dtos.Plants;

public class PlantHealthCheckDto
{
    public Guid Id { get; set; }
    public PlantHealthStatus? Status { get; set; }
    public string Comment { get; set; } = "";

    /// <summary>Null until diagnosed, which is also when the card offers to ask.</summary>
    public PlantHealthAnalysis? Analysis { get; set; }

    public DateTime? AnalyzedAt { get; set; }
    public string? AnalysisModel { get; set; }
    public DateTime? PlannedAt { get; set; }
    public DateOnly CheckedOn { get; set; }
    public DateTime CreatedAt { get; set; }

    /// <summary>Ids only, served from /api/plants/photos/{id} like every other photo.</summary>
    public Guid[] PhotoIds { get; set; } = Array.Empty<Guid>();
}
