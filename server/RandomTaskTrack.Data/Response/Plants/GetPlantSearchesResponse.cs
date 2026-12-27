using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Plants;

public class GetPlantSearchesResponse : BaseResponse
{
    /// <summary>Newest first.</summary>
    public List<PlantSearchDto> Searches { get; set; } = new();
}
