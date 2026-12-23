using RandomTaskTrack.Data.Models.Enums;

namespace RandomTaskTrack.Data.Models.Jobs;

public class AiJob
{
    public Guid Id { get; set; }

    /// <summary>See AiJobKinds.</summary>
    public string Kind { get; set; } = "";

    public Guid TargetId { get; set; }
    public AiJobStatus Status { get; set; } = AiJobStatus.Running;

    /// <summary>Raw jsonb: the operation's response, as HTTP would have sent it.</summary>
    public string? Result { get; set; }

    public string? Error { get; set; }
    public string? ErrorCode { get; set; }
}
