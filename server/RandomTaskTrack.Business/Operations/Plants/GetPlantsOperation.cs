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
/// The whole tab in one round trip: every plant, its care schedule and the
/// tasks that schedule has on the board. What the finder came up with is not
/// among them: see GetPlantSearchesOperation.
/// </summary>
public class GetPlantsOperation : BaseOperation<GetPlantsRequest, GetPlantsResponse>
{
    private readonly IPlantsRepository _plantsRepository;

    public GetPlantsOperation(
        ILogger<GetPlantsOperation> logger,
        IValidator<GetPlantsRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
    }

    protected override async Task<GetPlantsResponse> Execute(GetPlantsRequest request, IUnitOfWork unitOfWork)
    {
        List<Plant> plants = await _plantsRepository.GetAllAsync(unitOfWork);

        return new GetPlantsResponse { Plants = await PlantLoader.LoadAsync(plants, _plantsRepository, unitOfWork) };
    }
}
