using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Gear;

public class DeleteGearPhotoRequest : AuthenticatedRequest
{
    public Guid PhotoId { get; set; }
}
