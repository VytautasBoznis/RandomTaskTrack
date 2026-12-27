using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Gear;

namespace RandomTaskTrack.Data.Dtos.Gear;

/// <summary>A GearItem with its reading as an object rather than as stored.</summary>
public class GearItemDto
{
    public Guid Id { get; set; }
    public GearKind Kind { get; set; }
    public string Name { get; set; } = "";
    public string Quantity { get; set; } = "";
    public decimal? Amount { get; set; }
    public string? Unit { get; set; }
    public decimal? LowAt { get; set; }
    public string Location { get; set; } = "";
    public string Specs { get; set; } = "";
    public string UsedFor { get; set; } = "";
    public GearReading? Reading { get; set; }
    public DateTime? ReadAt { get; set; }
    public string? ReadingModel { get; set; }
    public Guid[] PhotoIds { get; set; } = Array.Empty<Guid>();
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
