using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Gear;

/// <summary>Sent as a file. See GetPlantPhotoResponse.</summary>
public class GetGearPhotoResponse : BaseResponse
{
    public byte[] Image { get; set; } = Array.Empty<byte>();
    public string MediaType { get; set; } = "";
}
