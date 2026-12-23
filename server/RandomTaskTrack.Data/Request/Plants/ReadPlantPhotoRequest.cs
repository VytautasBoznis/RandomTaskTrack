using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Plants;

public class ReadPlantPhotoRequest : AuthenticatedRequest
{
    public Guid PhotoId { get; set; }
}
