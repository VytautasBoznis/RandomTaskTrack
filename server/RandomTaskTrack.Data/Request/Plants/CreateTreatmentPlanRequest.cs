using RandomTaskTrack.Data.Models.Plants;
using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Plants;

/// <summary>Puts the chosen steps of a diagnosis on the board, counted from today.</summary>
public class CreateTreatmentPlanRequest : AuthenticatedRequest
{
    public Guid CheckId { get; set; }
    public List<PlantTreatmentStep> Steps { get; set; } = new();
}
