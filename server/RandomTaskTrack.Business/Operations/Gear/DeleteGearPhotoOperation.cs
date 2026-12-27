using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Data.Request.Gear;
using RandomTaskTrack.Data.Response.Gear;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Gear;

namespace RandomTaskTrack.Business.Operations.Gear;

public class DeleteGearPhotoOperation : BaseOperation<DeleteGearPhotoRequest, DeleteGearPhotoResponse>
{
    private readonly IGearRepository _gearRepository;

    public DeleteGearPhotoOperation(
        ILogger<DeleteGearPhotoOperation> logger,
        IValidator<DeleteGearPhotoRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IGearRepository gearRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _gearRepository = gearRepository;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<DeleteGearPhotoResponse> Execute(DeleteGearPhotoRequest request, IUnitOfWork unitOfWork)
    {
        return new DeleteGearPhotoResponse
        {
            Success = await _gearRepository.DeletePhotoAsync(request.PhotoId, unitOfWork)
        };
    }
}
