using Dapper;
using RandomTaskTrack.Business.Repositories.Projects;
using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Dtos.Tasks;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Plants;
using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Plants;

namespace RandomTaskTrack.Business.Repositories.Plants;

public class PlantsRepository : IPlantsRepository
{
    private const string SelectColumns = @"
        id, kind, name, location, species, latin_name, acquired_on, checkins_from, notes, description,
        profile::text AS profile, researched_at, research_model, needs_summary, needs_asked_at,
        needs_model, search_id, suggestion::text AS suggestion, created_at, updated_at";

    private const string SearchColumns = "id, query, asked_at, model, created_at";

    /// <summary>Everything but the bytes. See PlantPhotoDto for why.</summary>
    private const string SelectPhotoMeta = @"
        id, plant_id, media_type, stage, note, taken_on, created_at";

    private const string SelectHealthColumns = @"
        h.id, h.plant_id, h.status, h.comment, h.analysis::text AS analysis, h.analyzed_at,
        h.analysis_model, h.planned_at, h.checked_on, h.created_at,
        ARRAY(SELECT p.id
              FROM tracker.plant_photos p
              WHERE p.health_check_id = h.id
              ORDER BY p.id) AS photo_ids";

    /// <summary>
    /// The link is a jsonb field rather than a column (see the plants
    /// migration), so this filter cannot use an index. It does not need to:
    /// both queries are already narrowed to pending rows, and pending tasks
    /// only ever exist out to the materializer's 21-day horizon.
    /// </summary>
    private const string ByPlantId = "data ->> 'plantId' = ANY(@plantIds)";

    public async Task<List<Plant>> GetAllAsync(IUnitOfWork unitOfWork)
    {
        var rows = await unitOfWork.Connection.QueryAsync<Plant>(
            $@"SELECT {SelectColumns}
               FROM tracker.plant_plants
               WHERE kind <> @candidate
               ORDER BY lower(name)",
            new { candidate = (int)PlantKind.Candidate },
            unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task<Plant?> GetByIdAsync(Guid id, IUnitOfWork unitOfWork)
    {
        return await unitOfWork.Connection.QueryFirstOrDefaultAsync<Plant>(
            $"SELECT {SelectColumns} FROM tracker.plant_plants WHERE id = @id",
            new { id },
            unitOfWork.Transaction);
    }

    public async Task CreateAsync(Plant plant, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"INSERT INTO tracker.plant_plants
                  (id, kind, name, location, species, latin_name, acquired_on, checkins_from, notes,
                   description, profile, researched_at, research_model, search_id, suggestion)
              VALUES
                  (@Id, @Kind, @Name, @Location, @Species, @LatinName, @AcquiredOn, @CheckinsFrom, @Notes,
                   @Description, @Profile::jsonb, @ResearchedAt, @ResearchModel, @SearchId, @Suggestion::jsonb)",
            plant,
            unitOfWork.Transaction);
    }

    public async Task UpdateAsync(Plant plant, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"UPDATE tracker.plant_plants
              SET kind          = @Kind,
                  name          = @Name,
                  location      = @Location,
                  species       = @Species,
                  latin_name    = @LatinName,
                  acquired_on   = @AcquiredOn,
                  checkins_from = @CheckinsFrom,
                  notes         = @Notes,
                  updated_at    = now()
              WHERE id = @Id",
            plant,
            unitOfWork.Transaction);
    }

    public async Task SaveProfileAsync(Plant plant, IUnitOfWork unitOfWork)
    {
        // The lookup only names the species when the user has not. A hand-typed
        // correction is the better answer by definition — it came from someone
        // holding the plant. Decided here rather than on the row the lookup
        // started from, because it can be typed in while the lookup runs.
        await unitOfWork.Connection.ExecuteAsync(
            @"UPDATE tracker.plant_plants
              SET description    = @Description,
                  profile        = @Profile::jsonb,
                  species        = COALESCE(NULLIF(btrim(species), ''), @Species),
                  latin_name     = COALESCE(NULLIF(btrim(latin_name), ''), @LatinName),
                  researched_at  = @ResearchedAt,
                  research_model = @ResearchModel,
                  updated_at     = now()
              WHERE id = @Id",
            plant,
            unitOfWork.Transaction);
    }

    public async Task<bool> DeleteAsync(Guid id, IUnitOfWork unitOfWork)
    {
        int affected = await unitOfWork.Connection.ExecuteAsync(
            "DELETE FROM tracker.plant_plants WHERE id = @id",
            new { id },
            unitOfWork.Transaction);

        return affected > 0;
    }

    public async Task<List<PlantSearch>> GetSearchesAsync(IUnitOfWork unitOfWork)
    {
        var rows = await unitOfWork.Connection.QueryAsync<PlantSearch>(
            $"SELECT {SearchColumns} FROM tracker.plant_searches ORDER BY created_at DESC",
            transaction: unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task<PlantSearch?> GetSearchAsync(Guid id, IUnitOfWork unitOfWork)
    {
        return await unitOfWork.Connection.QueryFirstOrDefaultAsync<PlantSearch>(
            $"SELECT {SearchColumns} FROM tracker.plant_searches WHERE id = @id",
            new { id },
            unitOfWork.Transaction);
    }

    public async Task<List<Plant>> GetFoundAsync(Guid[] searchIds, IUnitOfWork unitOfWork)
    {
        var rows = await unitOfWork.Connection.QueryAsync<Plant>(
            $@"SELECT {SelectColumns}
               FROM tracker.plant_plants
               WHERE search_id = ANY(@searchIds)
               ORDER BY (suggestion ->> 'position')::int",
            new { searchIds },
            unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task CreateSearchAsync(PlantSearch search, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            "INSERT INTO tracker.plant_searches (id, query) VALUES (@Id, @Query)",
            search,
            unitOfWork.Transaction);
    }

    public async Task<bool> MarkSearchAnsweredAsync(Guid id, string model, IUnitOfWork unitOfWork)
    {
        int affected = await unitOfWork.Connection.ExecuteAsync(
            "UPDATE tracker.plant_searches SET asked_at = now(), model = @model WHERE id = @id",
            new { id, model },
            unitOfWork.Transaction);

        return affected > 0;
    }

    public async Task<bool> DeleteSearchAsync(Guid id, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            "DELETE FROM tracker.plant_plants WHERE search_id = @id AND kind = @candidate",
            new { id, candidate = (int)PlantKind.Candidate },
            unitOfWork.Transaction);

        int affected = await unitOfWork.Connection.ExecuteAsync(
            "DELETE FROM tracker.plant_searches WHERE id = @id",
            new { id },
            unitOfWork.Transaction);

        return affected > 0;
    }

    public async Task<List<PlantPhotoDto>> GetPhotosAsync(IEnumerable<Guid> plantIds, IUnitOfWork unitOfWork)
    {
        Guid[] ids = plantIds.ToArray();

        if (ids.Length == 0)
        {
            return new List<PlantPhotoDto>();
        }

        var rows = await unitOfWork.Connection.QueryAsync<PlantPhotoDto>(
            $@"SELECT {SelectPhotoMeta}
               FROM tracker.plant_photos
               WHERE plant_id = ANY(@ids)
                 AND health_check_id IS NULL
               ORDER BY taken_on DESC, created_at DESC",
            new { ids },
            unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task<PlantPhoto?> GetPhotoAsync(Guid photoId, IUnitOfWork unitOfWork)
    {
        return await unitOfWork.Connection.QueryFirstOrDefaultAsync<PlantPhoto>(
            $"SELECT {SelectPhotoMeta}, image FROM tracker.plant_photos WHERE id = @photoId",
            new { photoId },
            unitOfWork.Transaction);
    }

    public async Task<PlantPhoto?> GetLatestPhotoAsync(Guid plantId, IUnitOfWork unitOfWork)
    {
        return await unitOfWork.Connection.QueryFirstOrDefaultAsync<PlantPhoto>(
            $@"SELECT {SelectPhotoMeta}, image
               FROM tracker.plant_photos
               WHERE plant_id = @plantId
                 AND health_check_id IS NULL
               ORDER BY taken_on DESC, created_at DESC
               LIMIT 1",
            new { plantId },
            unitOfWork.Transaction);
    }

    public async Task AddPhotoAsync(PlantPhoto photo, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"INSERT INTO tracker.plant_photos
                  (id, plant_id, health_check_id, image, media_type, stage, note, taken_on)
              VALUES
                  (@Id, @PlantId, @HealthCheckId, @Image, @MediaType, @Stage, @Note, @TakenOn)",
            photo,
            unitOfWork.Transaction);
    }

    public async Task SavePhotoReadAsync(Guid photoId, string stage, string note, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"UPDATE tracker.plant_photos
              SET stage = @stage, note = @note
              WHERE id = @photoId",
            new { photoId, stage, note },
            unitOfWork.Transaction);
    }

    public async Task<bool> DeletePhotoAsync(Guid photoId, IUnitOfWork unitOfWork)
    {
        int affected = await unitOfWork.Connection.ExecuteAsync(
            "DELETE FROM tracker.plant_photos WHERE id = @photoId",
            new { photoId },
            unitOfWork.Transaction);

        return affected > 0;
    }

    public async Task<List<PlantHealthCheck>> GetHealthChecksAsync(IEnumerable<Guid> plantIds, IUnitOfWork unitOfWork)
    {
        var rows = await unitOfWork.Connection.QueryAsync<PlantHealthCheck>(
            $@"SELECT {SelectHealthColumns}
               FROM tracker.plant_health_checks h
               WHERE h.plant_id = ANY(@ids)
               ORDER BY h.created_at DESC",
            new { ids = plantIds.ToArray() },
            unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task<PlantHealthCheck?> GetHealthCheckAsync(Guid checkId, IUnitOfWork unitOfWork)
    {
        return await unitOfWork.Connection.QueryFirstOrDefaultAsync<PlantHealthCheck>(
            $"SELECT {SelectHealthColumns} FROM tracker.plant_health_checks h WHERE h.id = @checkId",
            new { checkId },
            unitOfWork.Transaction);
    }

    public async Task<List<PlantPhoto>> GetHealthPhotosAsync(Guid checkId, IUnitOfWork unitOfWork)
    {
        var rows = await unitOfWork.Connection.QueryAsync<PlantPhoto>(
            $@"SELECT {SelectPhotoMeta}, image
               FROM tracker.plant_photos
               WHERE health_check_id = @checkId
               ORDER BY id",
            new { checkId },
            unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task AddHealthCheckAsync(PlantHealthCheck check, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"INSERT INTO tracker.plant_health_checks
                  (id, plant_id, status, comment, checked_on)
              VALUES
                  (@Id, @PlantId, @Status, @Comment, @CheckedOn)",
            check,
            unitOfWork.Transaction);
    }

    public async Task SaveHealthAnalysisAsync(PlantHealthCheck check, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"UPDATE tracker.plant_health_checks
              SET status         = @Status,
                  analysis       = @Analysis::jsonb,
                  analyzed_at    = @AnalyzedAt,
                  analysis_model = @AnalysisModel
              WHERE id = @Id",
            check,
            unitOfWork.Transaction);
    }

    public async Task<bool> MarkHealthCheckPlannedAsync(Guid checkId, IUnitOfWork unitOfWork)
    {
        int affected = await unitOfWork.Connection.ExecuteAsync(
            @"UPDATE tracker.plant_health_checks
              SET planned_at = now()
              WHERE id = @checkId AND planned_at IS NULL",
            new { checkId },
            unitOfWork.Transaction);

        return affected > 0;
    }

    public async Task<bool> DeleteHealthCheckAsync(Guid checkId, IUnitOfWork unitOfWork)
    {
        int affected = await unitOfWork.Connection.ExecuteAsync(
            "DELETE FROM tracker.plant_health_checks WHERE id = @checkId",
            new { checkId },
            unitOfWork.Transaction);

        return affected > 0;
    }

    public async Task<List<PlantCheckIn>> GetCheckInsAsync(IEnumerable<Guid> plantIds, IUnitOfWork unitOfWork)
    {
        var rows = await unitOfWork.Connection.QueryAsync<PlantCheckIn>(
            @"SELECT id, plant_id, checked_on, note
              FROM tracker.plant_checkins
              WHERE plant_id = ANY(@ids)
                AND checked_on >= current_date - 31
              ORDER BY checked_on DESC",
            new { ids = plantIds.ToArray() },
            unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task AddCheckInAsync(PlantCheckIn checkIn, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"INSERT INTO tracker.plant_checkins (id, plant_id, checked_on, note)
              VALUES (@Id, @PlantId, @CheckedOn, @Note)
              ON CONFLICT (plant_id, checked_on) DO NOTHING",
            checkIn,
            unitOfWork.Transaction);
    }

    public async Task<DashboardCheckInsDto> CountCheckInsAsync(DateOnly today, IUnitOfWork unitOfWork)
    {
        return await unitOfWork.Connection.QuerySingleAsync<DashboardCheckInsDto>(
            @"SELECT count(*)::int AS total,
                     (count(*) FILTER (WHERE c.id IS NULL))::int AS left
              FROM tracker.plant_plants p
              LEFT JOIN tracker.plant_checkins c ON c.plant_id = p.id AND c.checked_on = @today
              WHERE p.checkins_from IS NOT NULL",
            new { today },
            unitOfWork.Transaction);
    }

    public async Task<List<Need>> GetNeedsAsync(IEnumerable<Guid> plantIds, IUnitOfWork unitOfWork)
    {
        var rows = await unitOfWork.Connection.QueryAsync<Need>(
            $"SELECT {NeedRows.Columns} FROM tracker.gear_needs WHERE plant_id = ANY(@ids) ORDER BY position",
            new { ids = plantIds.ToArray() },
            unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task SaveNeedsAsync(Guid plantId, string summary, string model, List<Need> needs, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"UPDATE tracker.plant_plants
              SET needs_summary  = @summary,
                  needs_asked_at = now(),
                  needs_model    = @model
              WHERE id = @plantId",
            new { plantId, summary, model },
            unitOfWork.Transaction);

        await NeedRows.ReplaceAsync(plantId, needs, unitOfWork);
    }

    public async Task<List<TaskListItemDto>> GetCareLogAsync(IEnumerable<Guid> plantIds, IUnitOfWork unitOfWork)
    {
        var rows = await unitOfWork.Connection.QueryAsync<TaskListItemDto>(
            $@"SELECT id, title, data::text AS data, due_on, status, completed_at
               FROM tracker.task_tasks
               WHERE completed_at >= now() - interval '31 days'
                 AND status <> @pending
                 AND {ByPlantId}
               ORDER BY completed_at DESC",
            new { plantIds = ToTextIds(plantIds), pending = (int)TaskItemStatus.Pending },
            unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task<List<TaskListItemDto>> GetPendingTasksAsync(IEnumerable<Guid> plantIds, IUnitOfWork unitOfWork)
    {
        string[] ids = ToTextIds(plantIds);

        if (ids.Length == 0)
        {
            return new List<TaskListItemDto>();
        }

        var rows = await unitOfWork.Connection.QueryAsync<TaskListItemDto>(
            $@"SELECT t.id, t.domain_id, d.code AS domain_code, d.name AS domain_name,
                      t.recurrence_id, t.title, t.notes, t.data::text AS data,
                      t.due_on, t.due_time, t.status, t.completed_at
               FROM tracker.task_tasks t
               INNER JOIN tracker.task_domains d ON d.id = t.domain_id
               WHERE t.status = @pending
                 AND t.{ByPlantId}
               ORDER BY t.due_on, t.title",
            new { plantIds = ids, pending = (int)TaskItemStatus.Pending },
            unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task<List<TaskListItemDto>> GetRecentCareAsync(Guid plantId, DateTime since, IUnitOfWork unitOfWork)
    {
        var rows = await unitOfWork.Connection.QueryAsync<TaskListItemDto>(
            $@"SELECT id, title, notes, due_on, status, completed_at
               FROM tracker.task_tasks
               WHERE completed_at >= @since
                 AND status <> @pending
                 AND {ByPlantId}
               ORDER BY completed_at DESC
               LIMIT 30",
            new { plantIds = new[] { plantId.ToString() }, since, pending = (int)TaskItemStatus.Pending },
            unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task<List<RecurrenceListItemDto>> GetCareRecurrencesAsync(IEnumerable<Guid> plantIds, IUnitOfWork unitOfWork)
    {
        string[] ids = ToTextIds(plantIds);

        if (ids.Length == 0)
        {
            return new List<RecurrenceListItemDto>();
        }

        var rows = await unitOfWork.Connection.QueryAsync<RecurrenceListItemDto>(
            $@"SELECT r.id, r.domain_id, d.code AS domain_code, r.title, r.notes,
                      r.data::text AS data, r.rule_type, r.interval_days, r.days_of_week,
                      r.day_of_month, r.anchor_mode, r.time_of_day, r.starts_on,
                      r.ends_on, r.is_active, r.last_due_on
               FROM tracker.task_recurrences r
               INNER JOIN tracker.task_domains d ON d.id = r.domain_id
               WHERE r.{ByPlantId}
               ORDER BY r.title",
            new { plantIds = ids },
            unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task<int> DeletePendingTasksAsync(Guid plantId, IUnitOfWork unitOfWork)
    {
        return await unitOfWork.Connection.ExecuteAsync(
            $@"DELETE FROM tracker.task_tasks
               WHERE status = @pending
                 AND {ByPlantId}",
            new { plantIds = new[] { plantId.ToString() }, pending = (int)TaskItemStatus.Pending },
            unitOfWork.Transaction);
    }

    /// <summary>
    /// jsonb ->> gives text, so the ids go over as text too. Comparing them as
    /// uuid would fail the whole query the first time any other scope writes a
    /// non-uuid `plantId` into a payload.
    /// </summary>
    private static string[] ToTextIds(IEnumerable<Guid> plantIds) =>
        plantIds.Select(id => id.ToString()).ToArray();
}
