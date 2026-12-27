using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Request.Plants;
using RandomTaskTrack.Data.Response.Plants;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Plants;

namespace RandomTaskTrack.Business.Operations.Plants;

/// <summary>Takes what it came up with too, except for plants that are wanted or owned by now.</summary>
public class DeletePlantSearchOperation : BaseOperation<DeletePlantSearchRequest, DeletePlantSearchResponse>
{
    private readonly IPlantsRepository _plantsRepository;

    public DeletePlantSearchOperation(
        ILogger<DeletePlantSearchOperation> logger,
        IValidator<DeletePlantSearchRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IPlantsRepository plantsRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _plantsRepository = plantsRepository;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<DeletePlantSearchResponse> Execute(DeletePlantSearchRequest request, IUnitOfWork unitOfWork)
    {
        if (!await _plantsRepository.DeleteSearchAsync(request.Id, unitOfWork))
        {
            throw new NotFoundException($"No plant search with id {request.Id}", ExceptionCodes.PLANT_SEARCH_NOT_FOUND);
        }

        return new DeletePlantSearchResponse { Success = true };
    }
}
