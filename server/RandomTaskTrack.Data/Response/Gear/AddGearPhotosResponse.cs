using RandomTaskTrack.Data.Dtos.Gear;
using RandomTaskTrack.Data.Dtos.Jobs;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Gear;

public class AddGearPhotosResponse : BaseResponse
{
    public GearItemDto Item { get; set; } = new();

    /// <summary>Reading them, just started. Set by the controller.</summary>
    public AiJobDto? Job { get; set; }
}
