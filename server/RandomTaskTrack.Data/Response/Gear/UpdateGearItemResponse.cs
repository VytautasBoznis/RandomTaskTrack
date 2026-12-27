using RandomTaskTrack.Data.Dtos.Gear;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Gear;

public class UpdateGearItemResponse : BaseResponse
{
    public GearItemDto Item { get; set; } = new();
}
