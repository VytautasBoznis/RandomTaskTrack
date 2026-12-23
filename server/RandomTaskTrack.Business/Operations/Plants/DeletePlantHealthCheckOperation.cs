using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Data.Request.Plants;
using RandomTaskTrack.Data.Response.Plants;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Plants;

namespace RandomTaskTrack.Business.Operations.Plants;

public class DeletePlantHealthCheckOperation : BaseOperation<DeletePlantHealthCheckRequest, DeletePlantHealthCheckResponse>
{
    private readonly IPlantsRepository _plantsRepository;

    public DeletePlantHealthCheckOperation(
        ILogger<DeletePlantHealthCheckOperation> logger,
        IValidator<DeletePlantHealthCheckRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<DeletePlantHealthCheckResponse> Execute(DeletePlantHealthCheckRequest request, IUnitOfWork unitOfWork)
    {
        return new DeletePlantHealthCheckResponse
        {
            Success = await _plantsRepository.DeleteHealthCheckAsync(request.CheckId, unitOfWork)
        };
    }
}
