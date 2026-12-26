using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Plants;

/// <summary>Confirms today's check-in. Always today: a missed day stays missed.</summary>
public class CheckInPlantRequest : AuthenticatedRequest
{
    public Guid PlantId { get; set; }
    public string? Note { get; set; }
}
