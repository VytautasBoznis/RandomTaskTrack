using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Gear;
using RandomTaskTrack.Data.Request.Gear;
using RandomTaskTrack.Data.Response.Gear;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Gear;

namespace RandomTaskTrack.Business.Operations.Gear;

public class GetGearPhotoOperation : BaseOperation<GetGearPhotoRequest, GetGearPhotoResponse>
{
    private readonly IGearRepository _gearRepository;

    public GetGearPhotoOperation(
        ILogger<GetGearPhotoOperation> logger,
        IValidator<GetGearPhotoRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IGearRepository gearRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _gearRepository = gearRepository;
    }

    protected override async Task<GetGearPhotoResponse> Execute(GetGearPhotoRequest request, IUnitOfWork unitOfWork)
    {
        GearPhoto photo = await _gearRepository.GetPhotoAsync(request.PhotoId, unitOfWork)
                          ?? throw new NotFoundException($"No photo with id {request.PhotoId}", ExceptionCodes.GEAR_NOT_FOUND);

        return new GetGearPhotoResponse { Image = photo.Image, MediaType = photo.MediaType };
    }
}
