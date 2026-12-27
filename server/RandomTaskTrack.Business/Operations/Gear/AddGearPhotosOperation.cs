using FluentValidation;
using Microsoft.Extensions.Logging;
using RandomTaskTrack.Business.Base;
using RandomTaskTrack.Business.Gear;
using RandomTaskTrack.Data.Models.Constants;
using RandomTaskTrack.Data.Models.Exceptions;
using RandomTaskTrack.Data.Models.Gear;
using RandomTaskTrack.Data.Request.Gear;
using RandomTaskTrack.Data.Response.Gear;
using RandomTaskTrack.Interfaces.Base;
using RandomTaskTrack.Interfaces.Repositories.Gear;

namespace RandomTaskTrack.Business.Operations.Gear;

public class AddGearPhotosOperation : BaseOperation<AddGearPhotosRequest, AddGearPhotosResponse>
{
    private readonly IGearRepository _gearRepository;

    public AddGearPhotosOperation(
        ILogger<AddGearPhotosOperation> logger,
        IValidator<AddGearPhotosRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IGearRepository gearRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _gearRepository = gearRepository;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<AddGearPhotosResponse> Execute(AddGearPhotosRequest request, IUnitOfWork unitOfWork)
    {
        if (await _gearRepository.GetByIdAsync(request.ItemId, unitOfWork) is null)
        {
            throw new NotFoundException($"No gear with id {request.ItemId}", ExceptionCodes.GEAR_NOT_FOUND);
        }

        await _gearRepository.AddPhotosAsync(GearMapper.ToPhotos(request.ItemId, request.Photos), unitOfWork);

        GearItem item = (await _gearRepository.GetByIdAsync(request.ItemId, unitOfWork))!;

        return new AddGearPhotosResponse { Item = GearMapper.ToDto(item) };
    }
}
