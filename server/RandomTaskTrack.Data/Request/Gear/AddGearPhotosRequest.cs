using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Gear;

public class AddGearPhotosRequest : AuthenticatedRequest
{
    public Guid ItemId { get; set; }
    public List<GearPhotoDraft> Photos { get; set; } = new();
}
