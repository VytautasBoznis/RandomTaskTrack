using RandomTaskTrack.Data.Models.Enums;

namespace RandomTaskTrack.Data.Models.Plants;

/// <summary>One entry in a plant's health log.</summary>
public class PlantHealthCheck
{
    public Guid Id { get; set; }
    public Guid PlantId { get; set; }

    /// <summary>Null when the entry passes no verdict — a plain comment.</summary>
    public PlantHealthStatus? Status { get; set; }

    public string Comment { get; set; } = "";

    /// <summary>Raw jsonb, shaped like PlantHealthAnalysis. Null until diagnosed.</summary>
    public string? Analysis { get; set; }

    public DateTime? AnalyzedAt { get; set; }
    public string? AnalysisModel { get; set; }

    /// <summary>When its treatment steps went on the board.</summary>
    public DateTime? PlannedAt { get; set; }

    public DateOnly CheckedOn { get; set; }
    public DateTime CreatedAt { get; set; }

    /// <summary>Its photos, by id. Filled in by the read, not a column.</summary>
    public Guid[] PhotoIds { get; set; } = Array.Empty<Guid>();
}
