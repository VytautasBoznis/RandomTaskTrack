using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Plants;

public class DiagnosePlantRequest : AuthenticatedRequest
{
    public Guid CheckId { get; set; }
}
