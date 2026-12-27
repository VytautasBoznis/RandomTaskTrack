using Dapper;
using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Interfaces.Base;

namespace RandomTaskTrack.Business.Repositories.Projects;

/// <summary>gear_needs, for the two repositories whose things have needs.</summary>
internal static class NeedRows
{
    public const string Columns = @"
        id, project_id, plant_id, position, kind, name, quantity, specs, why, optional, price, note,
        gear_id, picked, rejected_ids, not_needed";

    /// <summary>Leaves the project or the plant with exactly these. What only the
    /// owner sets is not written over: see CorrectNeedAsync.</summary>
    public static async Task ReplaceAsync(Guid ownerId, List<Need> needs, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"DELETE FROM tracker.gear_needs
              WHERE (project_id = @ownerId OR plant_id = @ownerId)
                AND id <> ALL (@kept)",
            new { ownerId, kept = needs.Select(need => need.Id).ToArray() },
            unitOfWork.Transaction);

        await unitOfWork.Connection.ExecuteAsync(
            @"INSERT INTO tracker.gear_needs
                  (id, project_id, plant_id, position, kind, name, quantity, specs, why, optional, price, note,
                   gear_id, picked, rejected_ids, not_needed)
              VALUES
                  (@Id, @ProjectId, @PlantId, @Position, @Kind, @Name, @Quantity, @Specs, @Why, @Optional, @Price, @Note,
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
            needs,
            unitOfWork.Transaction);
    }
}
