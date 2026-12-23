using RandomTaskTrack.Data.Dtos.Jobs;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Jobs;

public class AiJobsResponse : BaseResponse
{
    public List<AiJobDto> Jobs { get; set; } = new();
}
