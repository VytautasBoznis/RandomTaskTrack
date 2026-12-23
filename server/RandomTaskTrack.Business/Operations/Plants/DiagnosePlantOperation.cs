using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Plants;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Plants;
using RandomTaskTrack.Data.Request.Plants;
using RandomTaskTrack.Data.Response.Plants;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Plants;
using RandomTaskTrack.Interfaces.Repositories.Plants;

namespace RandomTaskTrack.Business.Operations.Plants;

/// <summary>
/// Asks what is wrong with a plant, going by one health check and everything
/// that led up to it: the earlier checks, the care schedule, and what was
/// actually done.
///
/// Failure is reported as failure. The check is already saved, so there is
/// nothing to rescue and the card offers to ask again.
/// </summary>
public class DiagnosePlantOperation : BaseOperation<DiagnosePlantRequest, DiagnosePlantResponse>
{
    private const int CareHistoryDays = 30;

    private readonly IPlantsRepository _plantsRepository;
    private readonly IPlantResearcher _researcher;

    public DiagnosePlantOperation(
        ILogger<DiagnosePlantOperation> logger,
        IValidator<DiagnosePlantRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository,
        IPlantResearcher researcher) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
        _researcher = researcher;
    }

    /// <summary>One UPDATE behind a network call. See ResearchPlantOperation.</summary>
    protected override bool RequiresTransaction => false;

    protected override async Task<DiagnosePlantResponse> Execute(DiagnosePlantRequest request, IUnitOfWork unitOfWork)
    {
        PlantHealthCheck check = await _plantsRepository.GetHealthCheckAsync(request.CheckId, unitOfWork)
                                 ?? throw new NotFoundException($"No health check with id {request.CheckId}", ExceptionCodes.PLANT_HEALTH_CHECK_NOT_FOUND);

        Plant plant = await _plantsRepository.GetByIdAsync(check.PlantId, unitOfWork)
                      ?? throw new NotFoundException($"No plant with id {check.PlantId}", ExceptionCodes.PLANT_NOT_FOUND);

        // Newest first, as read.
        List<PlantHealthCheck> before = (await _plantsRepository.GetHealthChecksAsync([plant.Id], unitOfWork))
            .Where(other => other.CreatedAt < check.CreatedAt)
            .ToList();

        List<PlantPhoto> photos = await _plantsRepository.GetHealthPhotosAsync(check.Id, unitOfWork);
        List<PlantPhoto> earlier = await GetEarlierPhotosAsync(plant.Id, before, unitOfWork);

        PlantHealthResult result = await _researcher.DiagnoseAsync(
            new PlantHealthQuestion
            {
                Plant = plant,
                Check = PlantMapper.ToDto(check),
                Images = photos.Select(PlantMapper.ToAiImage).ToList(),
                EarlierImages = earlier.Select(PlantMapper.ToAiImage).ToList(),
                EarlierOn = earlier.FirstOrDefault()?.TakenOn,
                History = before.Select(PlantMapper.ToDto).Reverse().ToList(),
                Schedule = await _plantsRepository.GetCareRecurrencesAsync([plant.Id], unitOfWork),
                RecentCare = await _plantsRepository.GetRecentCareAsync(plant.Id, DateTime.UtcNow.AddDays(-CareHistoryDays), unitOfWork),
                Pending = await _plantsRepository.GetPendingTasksAsync([plant.Id], unitOfWork)
            },
            CancellationToken.None);

        check.Analysis = PlantMapper.Serialize(result.Analysis);
        check.AnalyzedAt = DateTime.UtcNow;
        check.AnalysisModel = result.Model;

        // A verdict outside the three leaves whatever the user said, if anything.
        check.Status = result.Analysis.Status switch
        {
            "healthy" => PlantHealthStatus.Healthy,
            "watch" => PlantHealthStatus.Watch,
            "sick" => PlantHealthStatus.Sick,
            _ => check.Status
        };

        await _plantsRepository.SaveHealthAnalysisAsync(check, unitOfWork);

        return new DiagnosePlantResponse
        {
            Plant = await PlantLoader.LoadAsync(plant.Id, _plantsRepository, unitOfWork)
        };
    }

    /// <summary>
    /// Something to compare against: the photos of the last check that had any,
    /// or failing that the newest stage photo, which is from before the trouble
    /// more often than not.
    /// </summary>
    private async Task<List<PlantPhoto>> GetEarlierPhotosAsync(Guid plantId, List<PlantHealthCheck> before, IUnitOfWork unitOfWork)
    {
        PlantHealthCheck? pictured = before.FirstOrDefault(other => other.PhotoIds.Length > 0);

        if (pictured is not null)
        {
            return await _plantsRepository.GetHealthPhotosAsync(pictured.Id, unitOfWork);
        }

        PlantPhoto? stage = await _plantsRepository.GetLatestPhotoAsync(plantId, unitOfWork);

        return stage is null ? [] : [stage];
    }
}
