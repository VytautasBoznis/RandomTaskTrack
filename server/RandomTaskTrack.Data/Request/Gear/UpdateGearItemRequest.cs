using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Gear;

/// <summary>Replaces everything that can be typed. Photos and their reading stay.</summary>
public class UpdateGearItemRequest : AuthenticatedRequest
{
    public Guid Id { get; set; }
    public GearDraft Item { get; set; } = new();
}
