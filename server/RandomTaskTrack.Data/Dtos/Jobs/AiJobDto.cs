using System.Text.Json;
using RandomTaskTrack.Data.Models.Enums;

namespace RandomTaskTrack.Data.Dtos.Jobs;

public class AiJobDto
{
    public Guid Id { get; set; }
    public string Kind { get; set; } = "";
    public Guid TargetId { get; set; }
    public AiJobStatus Status { get; set; }

    /// <summary>Set once done. Its shape is whatever the kind's operation returns.</summary>
    public JsonElement? Result { get; set; }

    /// <summary>Set once failed.</summary>
    public string? Error { get; set; }
    public string? ErrorCode { get; set; }
}
