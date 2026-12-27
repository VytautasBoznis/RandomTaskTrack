using Dapper;
using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Projects;

namespace RandomTaskTrack.Business.Repositories.Projects;

public class ProjectsRepository : IProjectsRepository
{
    private const string ProjectColumns = "id, title, details, summary, asked_at, ask_model, created_at, updated_at";

    private const string NeedColumns = @"
        id, project_id, position, kind, name, quantity, specs, why, optional, price, note,
        gear_id, picked, rejected_ids, not_needed";

    public async Task<List<Project>> GetAllAsync(IUnitOfWork unitOfWork)
    {
        List<Project> projects = (await unitOfWork.Connection.QueryAsync<Project>(
            $"SELECT {ProjectColumns} FROM tracker.gear_projects ORDER BY created_at DESC",
            transaction: unitOfWork.Transaction)).ToList();

        ILookup<Guid?, Need> needs = (await unitOfWork.Connection.QueryAsync<Need>(
            $"SELECT {NeedColumns} FROM tracker.gear_needs WHERE project_id IS NOT NULL ORDER BY position",
            transaction: unitOfWork.Transaction)).ToLookup(need => need.ProjectId);

        foreach (Project project in projects)
        {
            project.Needs = needs[project.Id].ToList();
        }

        return projects;
    }

    public async Task<Project?> GetByIdAsync(Guid id, IUnitOfWork unitOfWork)
    {
        Project? project = await unitOfWork.Connection.QueryFirstOrDefaultAsync<Project>(
            $"SELECT {ProjectColumns} FROM tracker.gear_projects WHERE id = @id",
            new { id },
            unitOfWork.Transaction);

        if (project is not null)
        {
            project.Needs = (await unitOfWork.Connection.QueryAsync<Need>(
                $"SELECT {NeedColumns} FROM tracker.gear_needs WHERE project_id = @id ORDER BY position",
                new { id },
                unitOfWork.Transaction)).ToList();
        }

        return project;
    }

    public async Task CreateAsync(Project project, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            "INSERT INTO tracker.gear_projects (id, title, details) VALUES (@Id, @Title, @Details)",
            project,
            unitOfWork.Transaction);
    }

    public async Task UpdateAsync(Project project, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"UPDATE tracker.gear_projects
              SET title      = @Title,
                  details    = @Details,
                  updated_at = now()
              WHERE id = @Id",
            project,
            unitOfWork.Transaction);
    }

    public async Task SaveAnswerAsync(Project project, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"UPDATE tracker.gear_projects
              SET summary   = @Summary,
                  asked_at  = @AskedAt,
                  ask_model = @AskModel
              WHERE id = @Id",
            project,
            unitOfWork.Transaction);

        await unitOfWork.Connection.ExecuteAsync(
            "DELETE FROM tracker.gear_needs WHERE project_id = @Id AND id <> ALL (@Kept)",
            new { project.Id, Kept = project.Needs.Select(need => need.Id).ToArray() },
            unitOfWork.Transaction);

        await unitOfWork.Connection.ExecuteAsync(
            @"INSERT INTO tracker.gear_needs
                  (id, project_id, position, kind, name, quantity, specs, why, optional, price, note,
                   gear_id, picked, rejected_ids, not_needed)
              VALUES
                  (@Id, @ProjectId, @Position, @Kind, @Name, @Quantity, @Specs, @Why, @Optional, @Price, @Note,
                   @GearId, @Picked, @RejectedIds, @NotNeeded)
              ON CONFLICT (id) DO UPDATE
              SET position = excluded.position,
                  kind     = excluded.kind,
                  name     = excluded.name,
                  quantity = excluded.quantity,
                  specs    = excluded.specs,
                  why      = excluded.why,
                  optional = excluded.optional,
                  price    = excluded.price,
                  note     = excluded.note,
                  gear_id  = excluded.gear_id,
                  picked   = excluded.picked",
            project.Needs,
            unitOfWork.Transaction);
    }

    public async Task<bool> DeleteAsync(Guid id, IUnitOfWork unitOfWork)
    {
        int affected = await unitOfWork.Connection.ExecuteAsync(
            "DELETE FROM tracker.gear_projects WHERE id = @id",
            new { id },
            unitOfWork.Transaction);

        return affected > 0;
    }

    public async Task<Need?> GetNeedAsync(Guid id, IUnitOfWork unitOfWork)
    {
        return await unitOfWork.Connection.QueryFirstOrDefaultAsync<Need>(
            $"SELECT {NeedColumns} FROM tracker.gear_needs WHERE id = @id",
            new { id },
            unitOfWork.Transaction);
    }

    public async Task CorrectNeedAsync(Need need, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"UPDATE tracker.gear_needs
              SET gear_id      = @GearId,
                  picked       = @Picked,
                  rejected_ids = @RejectedIds,
                  not_needed   = @NotNeeded,
                  note         = @Note
              WHERE id = @Id",
            need,
            unitOfWork.Transaction);
    }
}
