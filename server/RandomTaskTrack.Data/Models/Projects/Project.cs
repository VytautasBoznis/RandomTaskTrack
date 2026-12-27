namespace RandomTaskTrack.Data.Models.Projects;

/// <summary>Something to build, and what it takes.</summary>
public class Project
{
    public Guid Id { get; set; }
    public string Title { get; set; } = "";

    /// <summary>Size, budget, what is decided already.</summary>
    public string Details { get; set; } = "";

    /// <summary>How the AI would build it. Empty until it has answered.</summary>
    public string Summary { get; set; } = "";

    public DateTime? AskedAt { get; set; }
    public string? AskModel { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    /// <summary>Filled in by the operation, not a column.</summary>
    public List<Need> Needs { get; set; } = new();
}
