using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Plants;

/// <summary>Looks closer at a plant the finder came up with.</summary>
public class CheckPlantCandidateRequest : AuthenticatedRequest
{
    public Guid Id { get; set; }
}
