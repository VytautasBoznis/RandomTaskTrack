using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Plants;

/// <summary>What a pot label says. Either part can be missing.</summary>
public class FindPlantsRequest : AuthenticatedRequest
{
    public Guid? Id { get; set; }
    public string? LatinName { get; set; }
}
