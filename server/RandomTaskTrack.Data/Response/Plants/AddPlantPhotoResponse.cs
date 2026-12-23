using RandomTaskTrack.Data.Dtos.Jobs;
using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Plants;

public class AddPlantPhotoResponse : BaseResponse
{
    public PlantDto Plant { get; set; } = new();
    public Guid PhotoId { get; set; }

    /// <summary>
    /// The AI reading it, unless the stage was given by hand. The photo is
    /// stored and is a stage either way.
    /// </summary>
    public AiJobDto? Job { get; set; }
}
