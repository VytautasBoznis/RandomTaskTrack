using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Settings;

public class UpdateSettingsRequest : AuthenticatedRequest
{
    /// <summary>Null leaves it alone, blank goes back to the browser's own address.</summary>
    public string? LabelAddress { get; set; }

    /// <summary>Null leaves it alone.</summary>
    public string? HomeConditions { get; set; }

    /// <summary>Null leaves it alone.</summary>
    public string? Country { get; set; }
}
