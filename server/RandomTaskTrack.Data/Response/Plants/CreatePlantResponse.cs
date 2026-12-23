using RandomTaskTrack.Data.Dtos.Jobs;
using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Plants;

public class CreatePlantResponse : BaseResponse
{
    public PlantDto Plant { get; set; } = new();

    /// <summary>
    /// The lookup, already running. It may fail — no API key, provider down, a
    /// reply that was not JSON — and the plant is real either way; the card
    /// offers to look it up again.
    /// </summary>
    public AiJobDto? Job { get; set; }
}
