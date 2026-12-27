using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Request.Gear;
using RandomTaskTrack.Data.Response.Gear;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Gear;

namespace RandomTaskTrack.Business.Operations.Gear;

public class DeleteGearItemOperation : BaseOperation<DeleteGearItemRequest, DeleteGearItemResponse>
{
    private readonly IGearRepository _gearRepository;

    public DeleteGearItemOperation(
        ILogger<DeleteGearItemOperation> logger,
        IValidator<DeleteGearItemRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IGearRepository gearRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _gearRepository = gearRepository;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<DeleteGearItemResponse> Execute(DeleteGearItemRequest request, IUnitOfWork unitOfWork)
    {
        bool deleted = await _gearRepository.DeleteAsync(request.Id, unitOfWork);

        if (!deleted)
        {
            throw new NotFoundException($"No gear with id {request.Id}", ExceptionCodes.GEAR_NOT_FOUND);
        }

        return new DeleteGearItemResponse { Success = true };
    }
}
