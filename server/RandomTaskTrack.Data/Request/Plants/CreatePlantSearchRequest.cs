using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Plants;

public class CreatePlantSearchRequest : AuthenticatedRequest
{
    /// <summary>What the plant should be like, in the owner's words.</summary>
    public string Query { get; set; } = "";
}
