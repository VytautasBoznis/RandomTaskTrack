namespace RandomTaskTrack.Data.Models.Plants;

/// <summary>What the finder knew about a plant before anybody looked closer.
/// Stored whole as plant_plants.suggestion.</summary>
public class PlantSuggestion
{
    /// <summary>The order the AI listed them in, best first.</summary>
    public int Position { get; set; }

    /// <summary>How it fits what was asked for, and where it does not.</summary>
    public string Why { get; set; } = "";

    /// <summary>The first answer. The profile has a better one once there is a profile.</summary>
    public PlantWarnings Warnings { get; set; } = new();

    public PlantFacts Facts { get; set; } = new();
}

/// <summary>What the plant databases say about a name.</summary>
public class PlantFacts
{
    /// <summary>The name it went by before, which shops still use. Empty when it has not changed.</summary>
    public string OldName { get; set; } = "";

    /// <summary>GBIF answered, and does not know the name. It may not exist.</summary>
    public bool NameUnknown { get; set; }

    /// <summary>Null when no database says.</summary>
    public bool? PoisonousToPets { get; set; }

    public bool? PoisonousToPeople { get; set; }

    /// <summary>One line per database that knows it, for people and for the AI.</summary>
    public List<string> Found { get; set; } = new();
}
