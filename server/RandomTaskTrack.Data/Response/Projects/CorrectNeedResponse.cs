using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Projects;

public class CorrectNeedResponse : BaseResponse
{
    public Need Need { get; set; } = new();
}
