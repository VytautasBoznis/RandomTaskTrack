namespace RandomTaskTrack.Data.Models.Plants;

/// <summary>
/// The AI's diagnosis of one health check. Stored whole as
/// plant_health_checks.analysis and rendered as-is, except for
/// <see cref="Steps"/>, which can become dated tasks.
/// </summary>
public class PlantHealthAnalysis
{
    /// <summary>"healthy", "watch" or "sick". Also lifted into the row's own column.</summary>
    public string Status { get; set; } = "";

    /// <summary>A few words: "Spider mites", "Overwatering, early root rot".</summary>
    public string Diagnosis { get; set; } = "";

    /// <summary>"high", "medium" or "low", said out loud below "high" for the
    /// same reason the identification is.</summary>
    public string Confidence { get; set; } = "";

    /// <summary>What is going on and why it happened.</summary>
    public string Explanation { get; set; } = "";

    /// <summary>What in the photos points there, and what else it could be.</summary>
    public string Evidence { get; set; } = "";

    /// <summary>"better", "same" or "worse" than the previous check. Empty on the first.</summary>
    public string Trend { get; set; } = "";

    /// <summary>What to go and look at to settle it. Empty when it is settled.</summary>
    public string ToConfirm { get; set; } = "";

    /// <summary>The fix, in order.</summary>
    public List<PlantTreatmentStep> Steps { get; set; } = new();

    /// <summary>Well-meant things that would make it worse.</summary>
    public List<string> Avoid { get; set; } = new();
}

public class PlantTreatmentStep
{
    public string Title { get; set; } = "";

    /// <summary>Days from starting the treatment. 0 is the same day.</summary>
    public int DayOffset { get; set; }

    public string Notes { get; set; } = "";
}
