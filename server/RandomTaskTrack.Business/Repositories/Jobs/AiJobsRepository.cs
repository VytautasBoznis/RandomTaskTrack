using Dapper;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Jobs;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Jobs;

namespace RandomTaskTrack.Business.Repositories.Jobs;

public class AiJobsRepository : IAiJobsRepository
{
    private const string SelectColumns = "id, kind, target_id, status, result::text AS result, error, error_code";

    public async Task SweepAsync(IUnitOfWork unitOfWork)
    {
        // Two minutes is four missed heartbeats: long enough that a database
        // blip is not mistaken for a dead server.
        await unitOfWork.Connection.ExecuteAsync(
            @"UPDATE tracker.ai_jobs
              SET status = @failed, error = @error, error_code = @code, finished_at = now()
              WHERE status = @running AND heartbeat_at < now() - interval '2 minutes';

              DELETE FROM tracker.ai_jobs
              WHERE status <> @running AND finished_at < now() - interval '7 days'",
            new
            {
                failed = (int)AiJobStatus.Failed,
                running = (int)AiJobStatus.Running,
                error = "The server restarted before the answer came back. Ask again.",
                code = ExceptionCodes.AI_JOB_LOST
            },
            unitOfWork.Transaction);
    }

    public async Task<bool> TryCreateAsync(AiJob job, IUnitOfWork unitOfWork)
    {
        int affected = await unitOfWork.Connection.ExecuteAsync(
            @"INSERT INTO tracker.ai_jobs (id, kind, target_id)
              VALUES (@Id, @Kind, @TargetId)
              ON CONFLICT (kind, target_id) WHERE status = 1 DO NOTHING",
            job,
            unitOfWork.Transaction);

        return affected > 0;
    }

    public async Task<AiJob?> GetAsync(Guid id, IUnitOfWork unitOfWork)
    {
        return await unitOfWork.Connection.QueryFirstOrDefaultAsync<AiJob>(
            $"SELECT {SelectColumns} FROM tracker.ai_jobs WHERE id = @id",
            new { id },
            unitOfWork.Transaction);
    }

    public async Task<AiJob?> GetRunningAsync(string kind, Guid targetId, IUnitOfWork unitOfWork)
    {
        return await unitOfWork.Connection.QueryFirstOrDefaultAsync<AiJob>(
            $@"SELECT {SelectColumns} FROM tracker.ai_jobs
               WHERE kind = @kind AND target_id = @targetId AND status = @running",
            new { kind, targetId, running = (int)AiJobStatus.Running },
            unitOfWork.Transaction);
    }

    public async Task<List<AiJob>> GetAllRunningAsync(IUnitOfWork unitOfWork)
    {
        var rows = await unitOfWork.Connection.QueryAsync<AiJob>(
            $"SELECT {SelectColumns} FROM tracker.ai_jobs WHERE status = @running",
            new { running = (int)AiJobStatus.Running },
            unitOfWork.Transaction);

        return rows.ToList();
    }

    public async Task HeartbeatAsync(Guid id, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            "UPDATE tracker.ai_jobs SET heartbeat_at = now() WHERE id = @id",
            new { id },
            unitOfWork.Transaction);
    }

    public async Task FinishAsync(AiJob job, IUnitOfWork unitOfWork)
    {
        await unitOfWork.Connection.ExecuteAsync(
            @"UPDATE tracker.ai_jobs
              SET status = @Status, result = @Result::jsonb, error = @Error,
                  error_code = @ErrorCode, finished_at = now()
              WHERE id = @Id",
            job,
            unitOfWork.Transaction);
    }
}
