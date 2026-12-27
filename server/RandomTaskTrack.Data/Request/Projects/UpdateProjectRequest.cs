using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Projects;

/// <summary>Replaces what was typed. The needs stay as they are.</summary>
public class UpdateProjectRequest : AuthenticatedRequest
{
    public Guid Id { get; set; }
    public string Title { get; set; } = "";
    public string? Details { get; set; }
}
