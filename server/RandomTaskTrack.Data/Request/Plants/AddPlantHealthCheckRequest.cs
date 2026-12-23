using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Plants;

/// <summary>
/// Adds an entry to a plant's health log. Saving is all this does — the
/// diagnosis is a separate call, so a slow or failed answer never costs the
/// photos and the comment.
/// </summary>
public class AddPlantHealthCheckRequest : AuthenticatedRequest
{
    public Guid PlantId { get; set; }

    public string? Comment { get; set; }

    /// <summary>The user's own verdict. Optional; a diagnosis replaces it.</summary>
    public PlantHealthStatus? Status { get; set; }

    public List<PlantHealthPhoto> Photos { get; set; } = new();
}

public class PlantHealthPhoto
{
    /// <summary>Raw base64, no data: prefix.</summary>
    public string ImageBase64 { get; set; } = "";

    public string MediaType { get; set; } = "";
}
