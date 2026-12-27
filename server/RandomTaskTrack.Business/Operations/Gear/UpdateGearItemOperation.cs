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

public class UpdateGearItemOperation : BaseOperation<UpdateGearItemRequest, UpdateGearItemResponse>
{
    private readonly IGearRepository _gearRepository;

    public UpdateGearItemOperation(
        ILogger<UpdateGearItemOperation> logger,
        IValidator<UpdateGearItemRequest> validator,
        IUnitOfWorkFactory unitOfWorkFactory,
        OperationFactory operationFactory,
        IGearRepository gearRepository) : base(logger, unitOfWorkFactory, operationFactory, validator)
    {
        _gearRepository = gearRepository;
    }

    protected override bool RequiresTransaction => true;

    protected override async Task<UpdateGearItemResponse> Execute(UpdateGearItemRequest request, IUnitOfWork unitOfWork)
    {
        GearItem item = await _gearRepository.GetByIdAsync(request.Id, unitOfWork)
                        ?? throw new NotFoundException($"No gear with id {request.Id}", ExceptionCodes.GEAR_NOT_FOUND);

        GearMapper.Apply(request.Item, item);

        await _gearRepository.UpdateAsync(item, unitOfWork);

        return new UpdateGearItemResponse { Item = GearMapper.ToDto(item) };
    }
}
