using RandomTaskTrack.Data.Dtos.Jobs;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Jobs;

/// <summary>What every endpoint that asks the AI something answers with.</summary>
public class AiJobResponse : BaseResponse
{
    public AiJobDto Job { get; set; } = new();
}
