using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Plants;

public class AskPlantNeedsResponse : BaseResponse
{
    public PlantDto Plant { get; set; } = new();
}
