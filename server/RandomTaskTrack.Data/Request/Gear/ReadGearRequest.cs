using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Gear;

/// <summary>Has the AI look at an item's photos.</summary>
public class ReadGearRequest : AuthenticatedRequest
{
    public Guid Id { get; set; }
}
