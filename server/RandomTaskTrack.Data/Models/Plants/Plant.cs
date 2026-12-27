using RandomTaskTrack.Data.Models.Enums;

namespace RandomTaskTrack.Data.Models.Plants;

public class Plant
{
    public Guid Id { get; set; }

    /// <summary>A plant you have, a seed packet you have not sown yet, a plant you want, or one the finder came up with.</summary>
    public PlantKind Kind { get; set; } = PlantKind.Plant;

    /// <summary>What the user calls it, not the species. "The big one in the hall".</summary>
    public string Name { get; set; } = "";

    public string? Location { get; set; }
    public string? Species { get; set; }
    public string? LatinName { get; set; }
    public DateOnly? AcquiredOn { get; set; }

    /// <summary>The day daily check-ins were switched on, which is where missed
    /// days start counting. Null while they are off.</summary>
    public DateOnly? CheckinsFrom { get; set; }

    /// <summary>The user's own notes. A lookup never touches these.</summary>
    public string Notes { get; set; } = "";

    /// <summary>The free text the identification was made from.</summary>
    public string Description { get; set; } = "";

    /// <summary>Raw jsonb. Shaped like PlantProfile; '{}' until researched.</summary>
    public string Profile { get; set; } = "{}";

    public DateTime? ResearchedAt { get; set; }

    /// <summary>Which model answered, so an odd profile can be attributed.</summary>
    public string? ResearchModel { get; set; }

    /// <summary>How well the home suits it, from the last time somebody asked what
    /// it takes. The list is in gear_needs.</summary>
    public string NeedsSummary { get; set; } = "";

    public DateTime? NeedsAskedAt { get; set; }
    public string? NeedsModel { get; set; }

    /// <summary>The finder's search it came from. Stays once it is wanted.</summary>
    public Guid? SearchId { get; set; }

    /// <summary>Raw jsonb. Shaped like PlantSuggestion, null unless the finder came up with it.</summary>
    public string? Suggestion { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
