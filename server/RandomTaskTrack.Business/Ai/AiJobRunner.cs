using System.Collections.Concurrent;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Data.Dtos.Jobs;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Jobs;
using RandomTaskTrack.Data.Response.Base;
using RandomTaskTrack.Data.Response.Jobs;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Jobs;

namespace RandomTaskTrack.Business.Ai;

/// <summary>
/// Runs an operation that waits on the model outside the request that asked for
/// it, so nothing between the browser and here can hang up on an answer that is
/// already being paid for. See the ai_jobs migration.
///
/// A hosted service only for the way out: on shutdown it waits for the jobs it
/// has, because a deploy should not cost a finished answer either. How long it
/// may wait is HostOptions.ShutdownTimeout.
/// </summary>
public class AiJobRunner : IHostedService
{
    /// <summary>What MVC serializes responses with, so a result read out of a
    /// job is the same JSON the endpoint used to return.</summary>
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private static readonly TimeSpan HeartbeatInterval = TimeSpan.FromSeconds(30);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IUnitOfWorkFactory _unitOfWorkFactory;
    private readonly IAiJobsRepository _jobsRepository;
    private readonly ILogger<AiJobRunner> _logger;

    private readonly ConcurrentDictionary<Guid, Task> _running = new();

    public AiJobRunner(
        IServiceScopeFactory scopeFactory,
        IUnitOfWorkFactory unitOfWorkFactory,
        IAiJobsRepository jobsRepository,
        ILogger<AiJobRunner> logger)
    {
        _scopeFactory = scopeFactory;
        _unitOfWorkFactory = unitOfWorkFactory;
        _jobsRepository = jobsRepository;
        _logger = logger;
    }

    /// <summary>
    /// Starts the work, or hands back the job already doing it. `Started` says
    /// which, for the caller to whom the difference matters.
    /// </summary>
    public async Task<(AiJobResponse Response, bool Started)> StartOrJoinAsync<TResponse>(
        string kind,
        Guid targetId,
        Func<OperationFactory, Task<TResponse>> work) where TResponse : BaseResponse
    {
        await using IUnitOfWork unitOfWork = await _unitOfWorkFactory.CreateAsync();

        await _jobsRepository.SweepAsync(unitOfWork);

        var job = new AiJob { Id = Guid.NewGuid(), Kind = kind, TargetId = targetId };

        while (!await _jobsRepository.TryCreateAsync(job, unitOfWork))
        {
            AiJob? existing = await _jobsRepository.GetRunningAsync(kind, targetId, unitOfWork);

            if (existing is not null)
            {
                return (new AiJobResponse { Job = ToDto(existing) }, false);
            }

            // It finished between the two statements, so the slot is free now.
        }

        _running[job.Id] = Task.Run(() => RunAsync(job, work));

        return (new AiJobResponse { Job = ToDto(job) }, true);
    }

    public async Task<AiJobDto?> GetAsync(Guid id)
    {
        await using IUnitOfWork unitOfWork = await _unitOfWorkFactory.CreateAsync();

        await _jobsRepository.SweepAsync(unitOfWork);

        AiJob? job = await _jobsRepository.GetAsync(id, unitOfWork);

        return job is null ? null : ToDto(job);
    }

    public async Task<List<AiJobDto>> GetAllRunningAsync()
    {
        await using IUnitOfWork unitOfWork = await _unitOfWorkFactory.CreateAsync();

        await _jobsRepository.SweepAsync(unitOfWork);

        return (await _jobsRepository.GetAllRunningAsync(unitOfWork)).Select(ToDto).ToList();
    }

    Task IHostedService.StartAsync(CancellationToken cancellationToken) => Task.CompletedTask;

    async Task IHostedService.StopAsync(CancellationToken cancellationToken)
    {
        Task[] running = _running.Values.ToArray();

        if (running.Length == 0)
        {
            return;
        }

        _logger.LogInformation("Shutting down once {Count} AI job(s) have finished", running.Length);

        try
        {
            await Task.WhenAll(running).WaitAsync(cancellationToken);
        }
        catch (OperationCanceledException)
        {
            _logger.LogWarning("Shut down with AI jobs still running; their answers are lost");
        }
    }

    private async Task RunAsync<TResponse>(AiJob job, Func<OperationFactory, Task<TResponse>> work)
    {
        using var finished = new CancellationTokenSource();
        Task heartbeat = BeatAsync(job.Id, finished.Token);

        try
        {
            // The request's own scope is gone by now, so the job brings one.
            await using AsyncServiceScope scope = _scopeFactory.CreateAsyncScope();

            TResponse response = await work(scope.ServiceProvider.GetRequiredService<OperationFactory>());

            job.Result = JsonSerializer.Serialize(response, Json);
            job.Status = AiJobStatus.Done;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "AI job {Kind} for {TargetId} failed", job.Kind, job.TargetId);

            job.Status = AiJobStatus.Failed;
            job.Error = ex.Message;
            job.ErrorCode = (ex as BaseAppException)?.ErrorCode;
        }

        await finished.CancelAsync();
        await heartbeat;

        try
        {
            await using IUnitOfWork unitOfWork = await _unitOfWorkFactory.CreateAsync();

            await _jobsRepository.FinishAsync(job, unitOfWork);
        }
        catch (Exception ex)
        {
            // The operation has saved its answer already. Only the word that it
            // is done is lost, and the sweep will call the job failed.
            _logger.LogError(ex, "Could not record AI job {Id} as finished", job.Id);
        }

        _running.TryRemove(job.Id, out _);
    }

    private async Task BeatAsync(Guid jobId, CancellationToken finished)
    {
        using var timer = new PeriodicTimer(HeartbeatInterval);

        while (true)
        {
            try
            {
                if (!await timer.WaitForNextTickAsync(finished))
                {
                    return;
                }

                await using IUnitOfWork unitOfWork = await _unitOfWorkFactory.CreateAsync();

                await _jobsRepository.HeartbeatAsync(jobId, unitOfWork);
            }
            catch (OperationCanceledException)
            {
                return;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Missed a heartbeat for AI job {Id}", jobId);
            }
        }
    }

    private static AiJobDto ToDto(AiJob job) => new()
    {
        Id = job.Id,
        Kind = job.Kind,
        TargetId = job.TargetId,
        Status = job.Status,
        Result = job.Result is null ? null : JsonSerializer.Deserialize<JsonElement>(job.Result),
        Error = job.Error,
        ErrorCode = job.ErrorCode
    };
}
