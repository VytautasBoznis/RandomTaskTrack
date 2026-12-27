using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Projects;

public class AskProjectNeedsResponse : BaseResponse
{
    public Project Project { get; set; } = new();
}
