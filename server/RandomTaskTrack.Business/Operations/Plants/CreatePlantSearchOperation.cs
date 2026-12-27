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

/// <summary>Only saves the question. PlantSearchesController starts the asking as a job.</summary>
public class CreatePlantSearchOperation : BaseOperation<CreatePlantSearchRequest, CreatePlantSearchResponse>
{
    private readonly IPlantsRepository _plantsRepository;

    public CreatePlantSearchOperation(
        ILogger<CreatePlantSearchOperation> logger,
        IValidator<CreatePlantSearchRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<CreatePlantSearchResponse> Execute(CreatePlantSearchRequest request, IUnitOfWork unitOfWork)
    {
        var search = new PlantSearch { Id = Guid.NewGuid(), Query = request.Query.Trim() };

        await _plantsRepository.CreateSearchAsync(search, unitOfWork);

        return new CreatePlantSearchResponse
        {
            Search = await PlantLoader.LoadSearchAsync(search.Id, _plantsRepository, unitOfWork)
        };
    }
}
