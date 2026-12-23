using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Dtos.Tasks;
using RandomTaskTrack.Data.Models.Ai;

namespace RandomTaskTrack.Data.Models.Plants;

/// <summary>
/// Everything a diagnosis gets to work with. Most of what kills a houseplant is
/// how it is looked after, so the care it has actually had goes along with the
/// photos.
/// </summary>
public class PlantHealthQuestion
{
    public Plant Plant { get; set; } = new();
    public PlantHealthCheckDto Check { get; set; } = new();

    /// <summary>The photos on this check. Can be empty: a comment can be asked about too.</summary>
    public List<AiImage> Images { get; set; } = new();

    /// <summary>What it looked like last time, for comparison.</summary>
    public List<AiImage> EarlierImages { get; set; } = new();
    public DateOnly? EarlierOn { get; set; }

    /// <summary>The checks before this one, oldest first.</summary>
    public List<PlantHealthCheckDto> History { get; set; } = new();

    public List<RecurrenceListItemDto> Schedule { get; set; } = new();

    /// <summary>Care done or skipped lately, newest first.</summary>
    public List<TaskListItemDto> RecentCare { get; set; } = new();

    /// <summary>Still on the board, so a follow-up does not prescribe it twice.</summary>
    public List<TaskListItemDto> Pending { get; set; } = new();
}
