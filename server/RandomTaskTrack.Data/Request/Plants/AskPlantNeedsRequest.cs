using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Plants;

/// <summary>"What am I missing?": has the AI work out what keeping a plant takes
/// and what of it there is.</summary>
public class AskPlantNeedsRequest : AuthenticatedRequest
{
    public Guid Id { get; set; }
}
