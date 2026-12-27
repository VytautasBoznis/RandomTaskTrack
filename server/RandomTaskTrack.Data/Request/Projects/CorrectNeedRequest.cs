using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Projects;

/// <summary>What the owner says about a need. Both fields are the whole answer.</summary>
public class CorrectNeedRequest : AuthenticatedRequest
{
    public Guid Id { get; set; }

    /// <summary>The gear that covers it. Null means what it was matched with does not.</summary>
    public Guid? GearId { get; set; }

    public bool NotNeeded { get; set; }
}
