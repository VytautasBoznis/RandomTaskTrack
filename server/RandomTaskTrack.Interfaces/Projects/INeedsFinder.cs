using RandomTaskTrack.Data.Models.Gear;
using RandomTaskTrack.Data.Models.Projects;

namespace RandomTaskTrack.Interfaces.Projects;

/// <summary>"I want to build this. What does it take, and what of that do I have?"</summary>
public interface INeedsFinder
{
    /// <param name="project">With the needs it has now, so they keep their ids.</param>
    Task<NeedsAnswer> FindAsync(Project project, List<GearItem> gear, string homeConditions, CancellationToken cancellationToken);
}
