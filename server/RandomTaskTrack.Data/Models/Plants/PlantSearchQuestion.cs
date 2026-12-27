namespace RandomTaskTrack.Data.Models.Plants;

public class PlantSearchQuestion
{
    /// <summary>"Low light, safe for cats, trailing."</summary>
    public string Query { get; set; } = "";

    public string HomeConditions { get; set; } = "";
    public string Country { get; set; } = "";

    /// <summary>What they have or want already, which is no use suggesting.</summary>
    public List<string> Known { get; set; } = new();
}

public class PlantSearchResult
{
    /// <summary>Best first. Their facts are not filled in yet.</summary>
    public List<PlantCandidate> Candidates { get; set; } = new();

    public string Model { get; set; } = "";
}

public class PlantCandidate
{
    public string Name { get; set; } = "";
    public string LatinName { get; set; } = "";
    public string Why { get; set; } = "";
    public PlantWarnings? Warnings { get; set; }
}
