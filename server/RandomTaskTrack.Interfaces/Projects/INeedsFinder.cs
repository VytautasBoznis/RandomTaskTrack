using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Models.Gear;
using RandomTaskTrack.Data.Models.Projects;

namespace RandomTaskTrack.Interfaces.Projects;

/// <summary>"I want to build this, or keep this plant. What does it take, and what of that do I have?"</summary>
public interface INeedsFinder
{
    /// <param name="project">With the needs it has now, so they keep their ids.</param>
    Task<NeedsAnswer> FindForProjectAsync(Project project, List<GearItem> gear, string homeConditions, CancellationToken cancellationToken);

    /// <param name="plant">With the needs it has now, so they keep their ids.</param>
    Task<NeedsAnswer> FindForPlantAsync(PlantDto plant, List<GearItem> gear, string homeConditions, CancellationToken cancellationToken);
}
