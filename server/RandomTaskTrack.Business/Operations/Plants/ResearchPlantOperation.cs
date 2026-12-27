using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Plants;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Plants;
using RandomTaskTrack.Data.Request.Plants;
using RandomTaskTrack.Data.Response.Plants;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Plants;
using RandomTaskTrack.Interfaces.Repositories.Plants;
using RandomTaskTrack.Interfaces.Repositories.Settings;

namespace RandomTaskTrack.Business.Operations.Plants;

/// <summary>
/// The lookup: right after a plant is added, again after a failed one, or with a
/// better description once the thing has flowered and given itself away.
/// </summary>
public class ResearchPlantOperation : BaseOperation<ResearchPlantRequest, ResearchPlantResponse>
{
    private readonly IPlantsRepository _plantsRepository;
    private readonly ISettingsRepository _settingsRepository;
    private readonly IPlantResearcher _researcher;

    public ResearchPlantOperation(
        ILogger<ResearchPlantOperation> logger,
        IValidator<ResearchPlantRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository,
        ISettingsRepository settingsRepository,
        IPlantResearcher researcher) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
        _settingsRepository = settingsRepository;
        _researcher = researcher;
    }

    /// <summary>
    /// Deliberately not transactional: the write is a single UPDATE, and the
    /// lookup in front of it takes minutes. A transaction here would be an idle
    /// one held open for the duration.
    /// </summary>
    protected override bool RequiresTransaction => false;

    protected override async Task<ResearchPlantResponse> Execute(ResearchPlantRequest request, IUnitOfWork unitOfWork)
    {
        Plant plant = await _plantsRepository.GetByIdAsync(request.Id, unitOfWork)
                      ?? throw new NotFoundException($"No plant with id {request.Id}", ExceptionCodes.PLANT_NOT_FOUND);

        // A new description replaces the stored one: it is what the next
        // re-lookup should ask, and keeping the old one would make the profile
        // untraceable to the question that produced it.
        if (request.Description is not null)
        {
            plant.Description = request.Description.Trim();
        }

        // The newest photo is the plant as it looks now, which is the best thing
        // to be asking about — a seedling identified from its packet looks like
        // something else entirely three weeks later.
        PlantPhoto? photo = request.UsePhoto
            ? await _plantsRepository.GetLatestPhotoAsync(plant.Id, unitOfWork)
            : null;

        PlantFacts? facts = PlantMapper.SuggestionOf(plant)?.Facts;

        PlantResearchResult research = await _researcher.ResearchAsync(
            new PlantResearchQuestion
            {
                Name = plant.Name,
                Location = plant.Location,

                // Before the first lookup it can only have been typed, or have
                // come off a pot label.
                LatinName = plant.ResearchedAt is null ? plant.LatinName : null,
                Description = plant.Description,
                Kind = plant.Kind,
                Country = (await _settingsRepository.GetAsync(unitOfWork)).Country,
                Facts = facts,
                Image = photo is null ? null : PlantMapper.ToAiImage(photo)
            },
            CancellationToken.None);

        PlantSafety.Compare(research.Profile.Warnings, facts);

        plant.Profile = PlantMapper.Serialize(research.Profile);
        plant.ResearchedAt = DateTime.UtcNow;
        plant.ResearchModel = research.Model;

        // Only what the lookup would call it: SaveProfileAsync keeps a name that
        // was typed by hand.
        plant.Species = research.Profile.SpeciesCommon;
        plant.LatinName = research.Profile.SpeciesLatin;

        await _plantsRepository.SaveProfileAsync(plant, unitOfWork);

        return new ResearchPlantResponse
        {
            Plant = await PlantLoader.LoadAsync(plant.Id, _plantsRepository, unitOfWork)
        };
    }
}
