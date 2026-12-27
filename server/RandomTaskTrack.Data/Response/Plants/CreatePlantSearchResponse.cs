using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Plants;

public class CreatePlantSearchResponse : BaseResponse
{
    public PlantSearchDto Search { get; set; } = new();
}
