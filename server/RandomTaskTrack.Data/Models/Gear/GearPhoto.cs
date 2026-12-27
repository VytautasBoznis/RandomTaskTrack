namespace RandomTaskTrack.Data.Models.Gear;

public class GearPhoto
{
    public Guid Id { get; set; }
    public Guid ItemId { get; set; }
    public byte[] Image { get; set; } = Array.Empty<byte>();
    public string MediaType { get; set; } = "";
}
