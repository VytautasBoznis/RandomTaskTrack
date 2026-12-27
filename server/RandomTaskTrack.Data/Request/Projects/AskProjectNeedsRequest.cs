using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Projects;

/// <summary>Has the AI work out what a project takes and what of it there is.</summary>
public class AskProjectNeedsRequest : AuthenticatedRequest
{
    public Guid Id { get; set; }
}
