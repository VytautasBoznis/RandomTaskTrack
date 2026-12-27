using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Dtos.Tasks;
using RandomTaskTrack.Data.Models.Plants;
using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Interfaces.Base;

namespace RandomTaskTrack.Interfaces.Repositories.Plants;

public interface IPlantsRepository
{
    /// <summary>Without what the finder came up with: see GetFoundAsync.</summary>
    Task<List<Plant>> GetAllAsync(IUnitOfWork unitOfWork);
    Task<Plant?> GetByIdAsync(Guid id, IUnitOfWork unitOfWork);
    Task CreateAsync(Plant plant, IUnitOfWork unitOfWork);
    Task UpdateAsync(Plant plant, IUnitOfWork unitOfWork);

    /// <summary>
    /// Writes back a finished lookup only. Split from UpdateAsync because the
    /// two have different owners: the user owns the name and their notes, the
    /// lookup owns the profile, and neither should overwrite the other.
    /// </summary>
    Task SaveProfileAsync(Plant plant, IUnitOfWork unitOfWork);

    Task<bool> DeleteAsync(Guid id, IUnitOfWork unitOfWork);

    // ── The finder ───────────────────────────────────────────────────────────

    /// <summary>Newest first.</summary>
    Task<List<PlantSearch>> GetSearchesAsync(IUnitOfWork unitOfWork);

    Task<PlantSearch?> GetSearchAsync(Guid id, IUnitOfWork unitOfWork);

    /// <summary>What the searches came up with, best first, whatever became of it.</summary>
    Task<List<Plant>> GetFoundAsync(Guid[] searchIds, IUnitOfWork unitOfWork);

    Task CreateSearchAsync(PlantSearch search, IUnitOfWork unitOfWork);

    /// <summary>False when the search was deleted meanwhile.</summary>
    Task<bool> MarkSearchAnsweredAsync(Guid id, string model, IUnitOfWork unitOfWork);

    /// <summary>Takes what it came up with, except for what is wanted or owned by now.</summary>
    Task<bool> DeleteSearchAsync(Guid id, IUnitOfWork unitOfWork);

    // ── Photos, which are also the stage history ─────────────────────────────

    /// <summary>Metadata only, newest first. Never selects the image column —
    /// the tab lists every photo of every plant.</summary>
    Task<List<PlantPhotoDto>> GetPhotosAsync(IEnumerable<Guid> plantIds, IUnitOfWork unitOfWork);

    /// <summary>With the bytes. For serving one, and for showing one to the AI.</summary>
    Task<PlantPhoto?> GetPhotoAsync(Guid photoId, IUnitOfWork unitOfWork);

    /// <summary>The plant as it looks now — what a re-lookup should be shown.</summary>
    Task<PlantPhoto?> GetLatestPhotoAsync(Guid plantId, IUnitOfWork unitOfWork);

    Task AddPhotoAsync(PlantPhoto photo, IUnitOfWork unitOfWork);

    /// <summary>Writes back what the AI made of a photo, after the fact.</summary>
    Task SavePhotoReadAsync(Guid photoId, string stage, string note, IUnitOfWork unitOfWork);

    Task<bool> DeletePhotoAsync(Guid photoId, IUnitOfWork unitOfWork);

    // ── The health log ───────────────────────────────────────────────────────

    /// <summary>Newest first, with the ids of each one's photos.</summary>
    Task<List<PlantHealthCheck>> GetHealthChecksAsync(IEnumerable<Guid> plantIds, IUnitOfWork unitOfWork);

    Task<PlantHealthCheck?> GetHealthCheckAsync(Guid checkId, IUnitOfWork unitOfWork);

    /// <summary>With the bytes, for showing them to the AI.</summary>
    Task<List<PlantPhoto>> GetHealthPhotosAsync(Guid checkId, IUnitOfWork unitOfWork);

    Task AddHealthCheckAsync(PlantHealthCheck check, IUnitOfWork unitOfWork);

    /// <summary>Writes back a finished diagnosis, and its verdict with it.</summary>
    Task SaveHealthAnalysisAsync(PlantHealthCheck check, IUnitOfWork unitOfWork);

    /// <summary>
    /// Claims the check's treatment plan. False when it was already on the
    /// board, which is what makes a double press harmless.
    /// </summary>
    Task<bool> MarkHealthCheckPlannedAsync(Guid checkId, IUnitOfWork unitOfWork);

    Task<bool> DeleteHealthCheckAsync(Guid checkId, IUnitOfWork unitOfWork);

    // ── Daily check-ins ──────────────────────────────────────────────────────

    /// <summary>The last month's, newest first.</summary>
    Task<List<PlantCheckIn>> GetCheckInsAsync(IEnumerable<Guid> plantIds, IUnitOfWork unitOfWork);

    /// <summary>A second one for the same day is dropped, so a double press is harmless.</summary>
    Task AddCheckInAsync(PlantCheckIn checkIn, IUnitOfWork unitOfWork);

    /// <summary>How many plants want a check-in, and how many are still waiting for today's.</summary>
    Task<DashboardCheckInsDto> CountCheckInsAsync(DateOnly today, IUnitOfWork unitOfWork);

    /// <summary>The last month's finished care for the given plants, newest first.</summary>
    Task<List<TaskListItemDto>> GetCareLogAsync(IEnumerable<Guid> plantIds, IUnitOfWork unitOfWork);

    // ── What it takes to keep one ────────────────────────────────────────────

    /// <summary>In the order the AI listed them.</summary>
    Task<List<Need>> GetNeedsAsync(IEnumerable<Guid> plantIds, IUnitOfWork unitOfWork);

    /// <summary>What the AI answered: the summary, and exactly these needs.</summary>
    Task SaveNeedsAsync(Guid plantId, string summary, string model, List<Need> needs, IUnitOfWork unitOfWork);

    // ── The task-engine side, joined on data->>'plantId' ─────────────────────

    /// <summary>Pending tasks for the given plants, soonest first.</summary>
    Task<List<TaskListItemDto>> GetPendingTasksAsync(IEnumerable<Guid> plantIds, IUnitOfWork unitOfWork);

    /// <summary>What was actually done or skipped since then, newest first —
    /// the first thing a diagnosis wants to know is when it was last watered.</summary>
    Task<List<TaskListItemDto>> GetRecentCareAsync(Guid plantId, DateTime since, IUnitOfWork unitOfWork);

    /// <summary>Care schedules for the given plants, paused ones included —
    /// hiding a paused schedule would leave no way to bring it back.</summary>
    Task<List<RecurrenceListItemDto>> GetCareRecurrencesAsync(IEnumerable<Guid> plantIds, IUnitOfWork unitOfWork);

    /// <summary>
    /// Every pending task for the plant, overdue ones included — unlike
    /// DeletePendingByRecurrenceAsync, which keeps them. The plant is being
    /// deleted, so "water it, 3 days late" is noise rather than history.
    /// Completed rows are never touched.
    /// </summary>
    Task<int> DeletePendingTasksAsync(Guid plantId, IUnitOfWork unitOfWork);
}
