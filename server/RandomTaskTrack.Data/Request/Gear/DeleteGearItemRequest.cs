using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Gear;

public class DeleteGearItemRequest : AuthenticatedRequest
{
    public Guid Id { get; set; }
}
