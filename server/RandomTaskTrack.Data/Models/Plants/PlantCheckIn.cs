namespace RandomTaskTrack.Data.Models.Plants;

/// <summary>One plant, looked at on one day. A day without one was missed.</summary>
public class PlantCheckIn
{
    public Guid Id { get; set; }
    public Guid PlantId { get; set; }
    public DateOnly CheckedOn { get; set; }
    public string Note { get; set; } = "";
}
