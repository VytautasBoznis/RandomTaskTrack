using RandomTaskTrack.Data.Request.Base;
using RandomTaskTrack.Data.Request.Gear;

namespace RandomTaskTrack.Data.Request.Projects;

/// <summary>"Got it": puts what was missing in the gear, and matches the need with it.</summary>
public class FulfilNeedRequest : AuthenticatedRequest
{
    public Guid Id { get; set; }
    public GearDraft Item { get; set; } = new();
}
