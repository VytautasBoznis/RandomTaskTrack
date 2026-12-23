using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Plants;

public class AddPlantHealthCheckResponse : BaseResponse
{
    /// <summary>The new entry is the first of its health checks.</summary>
    public PlantDto Plant { get; set; } = new();
}
