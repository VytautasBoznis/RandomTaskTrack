using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Plants;

public class FindPlantsResponse : BaseResponse
{
    /// <summary>One to open, several to choose from, or none.</summary>
    public List<Guid> PlantIds { get; set; } = new();
}
