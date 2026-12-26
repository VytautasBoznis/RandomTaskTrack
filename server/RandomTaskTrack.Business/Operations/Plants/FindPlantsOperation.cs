using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Plants;
using RandomTaskTrack.Data.Models.Plants;
using RandomTaskTrack.Data.Request.Plants;
using RandomTaskTrack.Data.Response.Plants;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Plants;

namespace RandomTaskTrack.Business.Operations.Plants;

/// <summary>
/// The plant a pot label is for. The id wins, so a label survives its Latin name
/// being corrected and two pots of one species stay apart. Without a known one
/// it is every plant of that species, under whichever name it goes by.
/// </summary>
public class FindPlantsOperation : BaseOperation<FindPlantsRequest, FindPlantsResponse>
{
    private readonly IPlantsRepository _plantsRepository;
    private readonly GbifSpecies _species;

    public FindPlantsOperation(
        ILogger<FindPlantsOperation> logger,
        IValidator<FindPlantsRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository,
        GbifSpecies species) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
        _species = species;
    }

    protected override async Task<FindPlantsResponse> Execute(FindPlantsRequest request, IUnitOfWork unitOfWork)
    {
        List<Plant> plants = await _plantsRepository.GetAllAsync(unitOfWork);

        if (plants.Any(plant => plant.Id == request.Id))
        {
            return new FindPlantsResponse { PlantIds = [request.Id!.Value] };
        }

        if (string.IsNullOrWhiteSpace(request.LatinName))
        {
            return new FindPlantsResponse();
        }

        string wanted = request.LatinName.Trim();
        long? wantedKey = await _species.FindKeyAsync(wanted);

        bool[] matches = await Task.WhenAll(plants.Select(plant => IsSameAsync(plant.LatinName?.Trim(), wanted, wantedKey)));

        return new FindPlantsResponse
        {
            PlantIds = plants.Where((_, index) => matches[index]).Select(plant => plant.Id).ToList()
        };
    }

    private async Task<bool> IsSameAsync(string? name, string wanted, long? wantedKey)
    {
        if (string.IsNullOrEmpty(name))
        {
            return false;
        }

        return string.Equals(name, wanted, StringComparison.OrdinalIgnoreCase)
               || (wantedKey is not null && await _species.FindKeyAsync(name) == wantedKey);
    }
}
