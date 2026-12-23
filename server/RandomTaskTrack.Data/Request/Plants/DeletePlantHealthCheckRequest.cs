using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Plants;

public class DeletePlantHealthCheckRequest : AuthenticatedRequest
{
    public Guid CheckId { get; set; }
}
