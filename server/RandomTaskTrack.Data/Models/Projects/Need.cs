using RandomTaskTrack.Data.Models.Enums;

namespace RandomTaskTrack.Data.Models.Projects;

/// <summary>One thing that is needed. There is one when GearId is set.</summary>
public class Need
{
    public Guid Id { get; set; }

    /// <summary>It is for a project or for a plant, never both.</summary>
    public Guid? ProjectId { get; set; }

    public Guid? PlantId { get; set; }
    public int Position { get; set; }

    public GearKind Kind { get; set; }
    public string Name { get; set; } = "";
    public string Quantity { get; set; } = "";
    public string Specs { get; set; } = "";
    public string Why { get; set; } = "";
    public bool Optional { get; set; }

    /// <summary>Roughly, in euros, for all of it.</summary>
    public decimal? Price { get; set; }

    /// <summary>About the match: "there is 1 m, this takes 5".</summary>
    public string Note { get; set; } = "";

    public Guid? GearId { get; set; }

    /// <summary>The owner chose GearId. Means nothing without one.</summary>
    public bool Picked { get; set; }

    /// <summary>Gear the owner said is not this.</summary>
    public Guid[] RejectedIds { get; set; } = Array.Empty<Guid>();

    public bool NotNeeded { get; set; }

    /// <summary>The match is the owner's, so the AI leaves it alone.</summary>
    public bool IsPicked() => Picked && GearId is not null;

    /// <summary>The owner has said something about it, so it stays on the list.</summary>
    public bool IsCorrected() => IsPicked() || NotNeeded || RejectedIds.Length > 0;
}
