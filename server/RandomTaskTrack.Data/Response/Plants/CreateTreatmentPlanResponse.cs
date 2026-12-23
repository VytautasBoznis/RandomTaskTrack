using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Plants;

public class CreateTreatmentPlanResponse : BaseResponse
{
    public PlantDto Plant { get; set; } = new();

    /// <summary>How many dated tasks went on the board. Zero when they were already there.</summary>
    public int CreatedTaskCount { get; set; }
}
