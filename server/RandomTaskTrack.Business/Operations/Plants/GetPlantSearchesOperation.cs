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

/// <summary>Every search with what it came up with, and what became of that.</summary>
public class GetPlantSearchesOperation : BaseOperation<GetPlantSearchesRequest, GetPlantSearchesResponse>
{
    private readonly IPlantsRepository _plantsRepository;

    public GetPlantSearchesOperation(
        ILogger<GetPlantSearchesOperation> logger,
        IValidator<GetPlantSearchesRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
    }

    protected override async Task<GetPlantSearchesResponse> Execute(GetPlantSearchesRequest request, IUnitOfWork unitOfWork)
    {
        List<PlantSearch> searches = await _plantsRepository.GetSearchesAsync(unitOfWork);

        return new GetPlantSearchesResponse
        {
            Searches = await PlantLoader.LoadAsync(searches, _plantsRepository, unitOfWork)
        };
    }
}
