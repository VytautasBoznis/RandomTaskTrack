using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Projects;

public class GetProjectsResponse : BaseResponse
{
    public List<Project> Projects { get; set; } = new();
}
