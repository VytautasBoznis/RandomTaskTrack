using RandomTaskTrack.Data.Models.Enums;

namespace RandomTaskTrack.Data.Models.Gear;

public class GearItem
{
    public Guid Id { get; set; }
    public GearKind Kind { get; set; }

    /// <summary>Empty for one added from a photo that has not been read yet.</summary>
    public string Name { get; set; } = "";

    /// <summary>As typed: "2", "a pair". Blank for a consumable, which has an amount.</summary>
    public string Quantity { get; set; } = "";

    /// <summary>What is left of a consumable, kept by hand. Null when nobody has said.</summary>
    public decimal? Amount { get; set; }

    /// <summary>One of GearUnits.</summary>
    public string? Unit { get; set; }

    /// <summary>At this much or less it is running low. In the same unit.</summary>
    public decimal? LowAt { get; set; }

    public string Location { get; set; } = "";
    public string Specs { get; set; } = "";

    /// <summary>What it is already in use for. It still counts as something there is.</summary>
    public string UsedFor { get; set; } = "";

    /// <summary>Raw jsonb, shaped like GearReading. Null until a photo is read.</summary>
    public string? Reading { get; set; }

    public DateTime? ReadAt { get; set; }
    public string? ReadingModel { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    /// <summary>Newest first. Filled in by the read, not a column.</summary>
    public Guid[] PhotoIds { get; set; } = Array.Empty<Guid>();
}
