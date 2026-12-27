using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Plants;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Enums;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Plants;
using RandomTaskTrack.Data.Models.Settings;
using RandomTaskTrack.Data.Request.Plants;
using RandomTaskTrack.Data.Response.Plants;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Plants;
using RandomTaskTrack.Interfaces.Repositories.Plants;
using RandomTaskTrack.Interfaces.Repositories.Settings;

namespace RandomTaskTrack.Business.Operations.Plants;

/// <summary>
/// The AI turns the description into a handful of plants, and the plant databases check
/// their names and whether they are poisonous. The rest is only looked up for the ones
/// somebody opens: see CheckPlantCandidateOperation.
/// </summary>
public class AnswerPlantSearchOperation : BaseOperation<AnswerPlantSearchRequest, AnswerPlantSearchResponse>
{
    private readonly IPlantsRepository _plantsRepository;
    private readonly ISettingsRepository _settingsRepository;
    private readonly IPlantResearcher _researcher;
    private readonly PlantDatabases _databases;

    public AnswerPlantSearchOperation(
        ILogger<AnswerPlantSearchOperation> logger,
        IValidator<AnswerPlantSearchRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository,
        ISettingsRepository settingsRepository,
        IPlantResearcher researcher,
        PlantDatabases databases) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
        _settingsRepository = settingsRepository;
        _researcher = researcher;
        _databases = databases;
    }

    /// <summary>Only the saving is one, and that starts once everybody has answered.</summary>
    protected override bool RequiresTransaction => false;

    protected override async Task<AnswerPlantSearchResponse> Execute(AnswerPlantSearchRequest request, IUnitOfWork unitOfWork)
    {
        PlantSearch search = await _plantsRepository.GetSearchAsync(request.Id, unitOfWork) ?? throw NotFound(request.Id);

        // Asking the same again is a new search. This one has its answer.
        if (search.AskedAt is null)
        {
            await AnswerAsync(search, unitOfWork);
        }

        var response = new AnswerPlantSearchResponse
        {
            Search = await PlantLoader.LoadSearchAsync(search.Id, _plantsRepository, unitOfWork)
        };

        await unitOfWork.CommitAsync();

        return response;
    }

    /// <summary>Leaves the transaction it saves in open.</summary>
    private async Task AnswerAsync(PlantSearch search, IUnitOfWork unitOfWork)
    {
        AppSettings settings = await _settingsRepository.GetAsync(unitOfWork);
        List<Plant> known = await _plantsRepository.GetAllAsync(unitOfWork);

        PlantSearchResult result = await _researcher.SuggestAsync(
            new PlantSearchQuestion
            {
                Query = search.Query,
                HomeConditions = settings.HomeConditions,
                Country = settings.Country,
                Known = known
                    .Select(plant => string.IsNullOrWhiteSpace(plant.LatinName) ? plant.Species ?? plant.Name : plant.LatinName)
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToList()
            },
            CancellationToken.None);

        (string LatinName, PlantFacts Facts)[] checks =
            await Task.WhenAll(result.Candidates.Select(candidate => _databases.CheckAsync(candidate.LatinName)));

        var found = result.Candidates
            .Select((candidate, index) => (candidate, checks[index].LatinName, checks[index].Facts))

            // The same plant under its old and its new name.
            .DistinctBy(each => each.LatinName, StringComparer.OrdinalIgnoreCase)
            .ToList();

        await unitOfWork.BeginTransactionAsync();

        if (!await _plantsRepository.MarkSearchAnsweredAsync(search.Id, result.Model, unitOfWork))
        {
            throw NotFound(search.Id);
        }

        for (int i = 0; i < found.Count; i++)
        {
            (PlantCandidate candidate, string latinName, PlantFacts facts) = found[i];

            PlantSafety.Compare(candidate.Warnings, facts);

            await _plantsRepository.CreateAsync(
                new Plant
                {
                    Id = Guid.NewGuid(),
                    Kind = PlantKind.Candidate,
                    Name = candidate.Name,
                    LatinName = latinName,

                    // Goes along with every later question about the plant.
                    Description = $"I was looking for: {search.Query}",
                    SearchId = search.Id,
                    Suggestion = PlantMapper.Serialize(new PlantSuggestion
                    {
                        Position = i,
                        Why = candidate.Why,
                        Warnings = candidate.Warnings ?? new PlantWarnings(),
                        Facts = facts
                    })
                },
                unitOfWork);
        }
    }

    private static NotFoundException NotFound(Guid id) =>
        new($"No plant search with id {id}", ExceptionCodes.PLANT_SEARCH_NOT_FOUND);
}
