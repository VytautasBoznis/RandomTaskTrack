using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Plants;

public class DeletePlantSearchRequest : AuthenticatedRequest
{
    public Guid Id { get; set; }
}
