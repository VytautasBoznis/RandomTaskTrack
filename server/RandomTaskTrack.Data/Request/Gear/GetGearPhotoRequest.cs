using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Gear;

public class GetGearPhotoRequest : AuthenticatedRequest
{
    public Guid PhotoId { get; set; }
}
