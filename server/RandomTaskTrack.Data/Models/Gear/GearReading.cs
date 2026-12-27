namespace RandomTaskTrack.Data.Models.Gear;

/// <summary>
/// What the AI made of an item's photos. Stored whole and shown as it is. The
/// first five also fill in whatever the owner left empty on the item.
/// </summary>
public class GearReading
{
    public string Name { get; set; } = "";

    /// <summary>"tool", "equipment", "part" or "consumable".</summary>
    public string Kind { get; set; } = "";

    public string Specs { get; set; } = "";

    /// <summary>What a full package holds, not what is left in it.</summary>
    public decimal? Amount { get; set; }

    public string? Unit { get; set; }

    /// <summary>What it is, in a sentence or two.</summary>
    public string Summary { get; set; } = "";

    /// <summary>What is in it: "NPK 7-3-6 with iron", "peat, perlite, pH 5.5-6.5".</summary>
    public string Contents { get; set; } = "";

    /// <summary>How to use it, with the dose when the maker gives one.</summary>
    public string Use { get; set; } = "";

    public string GoodFor { get; set; } = "";

    /// <summary>What not to do with it, and who it is unsafe around.</summary>
    public string WatchOut { get; set; } = "";

    /// <summary>"high", "medium" or "low", said out loud below "high".</summary>
    public string Confidence { get; set; } = "";

    /// <summary>What could not be read, or what else it could be.</summary>
    public string Reasoning { get; set; } = "";
}

public class GearReadingResult
{
    public GearReading Reading { get; set; } = new();

    /// <summary>Which model answered. Stored on the item for attribution.</summary>
    public string Model { get; set; } = "";
}
