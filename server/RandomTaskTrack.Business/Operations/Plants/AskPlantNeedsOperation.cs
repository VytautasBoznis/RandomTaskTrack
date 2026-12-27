using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Plants;
using RandomTaskTrack.Business.Projects;
using RandomTaskTrack.Data.Dtos.Plants;
using RandomTaskTrack.Data.Models.Gear;
using RandomTaskTrack.Data.Models.Projects;
using RandomTaskTrack.Data.Request.Plants;
using RandomTaskTrack.Data.Response.Plants;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Projects;
using RandomTaskTrack.Interfaces.Repositories.Gear;
using RandomTaskTrack.Interfaces.Repositories.Plants;
using RandomTaskTrack.Interfaces.Repositories.Settings;

namespace RandomTaskTrack.Business.Operations.Plants;

/// <summary>
/// Asks what keeping a plant takes, or asks again. The same as for a project: the
/// answer replaces the list, except for what the owner said about it.
/// </summary>
public class AskPlantNeedsOperation : BaseOperation<AskPlantNeedsRequest, AskPlantNeedsResponse>
{
    private readonly IPlantsRepository _plantsRepository;
    private readonly IGearRepository _gearRepository;
    private readonly ISettingsRepository _settingsRepository;
    private readonly INeedsFinder _finder;

    public AskPlantNeedsOperation(
        ILogger<AskPlantNeedsOperation> logger,
        IValidator<AskPlantNeedsRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository,
        IGearRepository gearRepository,
        ISettingsRepository settingsRepository,
        INeedsFinder finder) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
        _gearRepository = gearRepository;
        _settingsRepository = settingsRepository;
        _finder = finder;
    }

    /// <summary>Only the saving is one, and that starts once the AI has answered.</summary>
    protected override bool RequiresTransaction => false;

    protected override async Task<AskPlantNeedsResponse> Execute(AskPlantNeedsRequest request, IUnitOfWork unitOfWork)
    {
        NeedsAnswer answer = await _finder.FindForPlantAsync(
            await PlantLoader.LoadAsync(request.Id, _plantsRepository, unitOfWork),
            await _gearRepository.GetAllAsync(unitOfWork),
            (await _settingsRepository.GetAsync(unitOfWork)).HomeConditions,
            CancellationToken.None);

        await unitOfWork.BeginTransactionAsync();

        // Read again: that took a while, and both may have been edited meanwhile.
        PlantDto plant = await PlantLoader.LoadAsync(request.Id, _plantsRepository, unitOfWork);
        List<GearItem> gear = await _gearRepository.GetAllAsync(unitOfWork);

        List<Need> needs = NeedsList.Merge(plant.Needs, answer.Needs, gear.Select(item => item.Id).ToHashSet());
        needs.ForEach(need => need.PlantId = plant.Id);

        await _plantsRepository.SaveNeedsAsync(plant.Id, answer.Summary, answer.Model, needs, unitOfWork);

        var response = new AskPlantNeedsResponse
        {
            Plant = await PlantLoader.LoadAsync(plant.Id, _plantsRepository, unitOfWork)
        };

        await unitOfWork.CommitAsync();

        return response;
    }
}
