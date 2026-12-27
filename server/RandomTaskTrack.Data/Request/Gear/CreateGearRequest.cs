using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Gear;

/// <summary>One item or a pasted list of them: all are saved, or none.</summary>
public class CreateGearRequest : AuthenticatedRequest
{
    public List<GearDraft> Items { get; set; } = new();

    /// <summary>Of the item, when there is just the one. They get read, and its
    /// name can then be left for that to fill in.</summary>
    public List<GearPhotoDraft> Photos { get; set; } = new();
}

public class GearDraft
{
    public GearKind Kind { get; set; }
    public string Name { get; set; } = "";
    public string? Quantity { get; set; }
    public decimal? Amount { get; set; }
    public string? Unit { get; set; }

    /// <summary>Null warns at a fifth of the amount.</summary>
    public decimal? LowAt { get; set; }

    public string? Location { get; set; }
    public string? Specs { get; set; }
    public string? UsedFor { get; set; }
}

public class GearPhotoDraft
{
    /// <summary>Raw base64, no data: prefix.</summary>
    public string ImageBase64 { get; set; } = "";

    public string MediaType { get; set; } = "";
}
