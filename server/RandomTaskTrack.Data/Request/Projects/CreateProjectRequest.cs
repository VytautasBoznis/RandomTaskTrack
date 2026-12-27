using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Projects;

public class CreateProjectRequest : AuthenticatedRequest
{
    public string Title { get; set; } = "";
    public string? Details { get; set; }
}
