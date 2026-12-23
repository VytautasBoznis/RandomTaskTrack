using RandomTaskTrack.Data.Models.Jobs;
using RandomTaskTrack.Interfaces.Base;

namespace RandomTaskTrack.Interfaces.Repositories.Jobs;

public interface IAiJobsRepository
{
    /// <summary>
    /// Fails the jobs whose server died under them, and drops finished ones
    /// nobody is waiting for any more. Run before every read, so a lost job can
    /// never look like one that is still going.
    /// </summary>
    Task SweepAsync(IUnitOfWork unitOfWork);

    /// <summary>False when this kind of job is already running for the target.</summary>
    Task<bool> TryCreateAsync(AiJob job, IUnitOfWork unitOfWork);

    Task<AiJob?> GetAsync(Guid id, IUnitOfWork unitOfWork);
    Task<AiJob?> GetRunningAsync(string kind, Guid targetId, IUnitOfWork unitOfWork);
    Task<List<AiJob>> GetAllRunningAsync(IUnitOfWork unitOfWork);
    Task HeartbeatAsync(Guid id, IUnitOfWork unitOfWork);
    Task FinishAsync(AiJob job, IUnitOfWork unitOfWork);
}
