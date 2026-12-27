using RandomTaskTrack.Data.Dtos.Gear;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Gear;

/// <summary>Reading the photos, when there are any, is a job the UI finds by
/// the item it is for.</summary>
public class CreateGearResponse : BaseResponse
{
    public List<GearItemDto> Items { get; set; } = new();
}
