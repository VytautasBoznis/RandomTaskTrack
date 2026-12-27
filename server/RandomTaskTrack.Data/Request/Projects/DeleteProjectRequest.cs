using RandomTaskTrack.Data.Request.Base;

namespace RandomTaskTrack.Data.Request.Projects;

public class DeleteProjectRequest : AuthenticatedRequest
{
    public Guid Id { get; set; }
}
