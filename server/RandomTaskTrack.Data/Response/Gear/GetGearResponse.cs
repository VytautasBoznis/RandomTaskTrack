using RandomTaskTrack.Data.Dtos.Gear;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Gear;

public class GetGearResponse : BaseResponse
{
    public List<GearItemDto> Items { get; set; } = new();
}
